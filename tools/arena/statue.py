"""Statuen der Kampfarenen: Körper aus weich verschmolzenen Formen (formenrechner.py), daraus ein vereinfachtes Netz und ein gemeinsames Bild je Arena
(Farbe, Relief, Glut), das Punkt für Punkt aus der Form gerechnet wird. Maße in Metern, y nach oben, Schauseite nach +z (wie im Spiel).
Braucht numpy, numba, scipy, scikit-image, fast_simplification, xatlas, embreex, Pillow. Aufruf über figuren<Nr>.py."""
import io, json, os, struct, time
import numpy as np
import formenrechner as S3
TAU = 2 * np.pi
V3 = lambda *v: np.array(v, float)
norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
stufe = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def lin(h): h = h.lstrip('#'); h = ''.join(q * 2 for q in h) if len(h) == 3 else h; c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def rot(rx=0, ry=0, rz=0):   # Grad; Spalten = Achsen der Form
    a, b, c = np.radians([rx, ry, rz]); X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z
def kurve(P, n=6):   # Catmull-Rom; Spalten beliebig (Lage, Halbmesser, …)
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [Q[-2]])
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
nz, zellen = S3.nz, S3.zellen


class Teil:
    """Ein Stück aus einem Stoff. spiegel: nur die rechte Hälfte (x ≥ 0) beschreiben. fein(P) = zusätzliche Höhe in Metern (nur im Relief), mal(q) = Stoff."""
    def __init__(s, stoff, k=0.03, spiegel=True, anteil=1.0, vox=0.016, fein=None, px=1.0, grob=None):
        s.stoff, s.k, s.spiegel, s.anteil, s.vox, s.fein, s.px, s.grob = stoff, k, spiegel, anteil, vox, fein, px, grob; s.Q, s.extra = [], []
    def _add(s, q, k, op): q[29] = max(s.k if k is None else k, 1e-6); q[30] = op; s.Q.append(q); return s
    def kette(s, L, k=None, sx=1.0, sy=1.0, seite=(1, 0, 0), op=0):   # L = [(x, y, z, r), …]; sx/sy = Stauchung längs/quer zu "seite"
        for a, b in zip(L[:-1], L[1:]):
            a, b = np.array(a, float), np.array(b, float); q = np.zeros(S3.SP); d = b[:3] - a[:3]; l = max(np.linalg.norm(d), 1e-6); d = d / l; t = V3(*seite); t = t - d * (t @ d); t = t / np.linalg.norm(t) if np.linalg.norm(t) > 1e-3 else norm(np.cross(d, [0.3, 0.5, 0.8]))
            q[1:4], q[4:7], q[7], q[8], q[9], q[10], q[11:14], q[14:17], q[31] = a[:3], b[:3], a[3], b[3], sx, sy, t, np.cross(d, t), l * l; s._add(q, k, op)
        return s
    def ei(s, p, r, dreh=None, k=None, op=0): q = np.zeros(S3.SP); q[0] = 1; q[1:4] = p; q[17:26] = (rot(*dreh) if dreh is not None else np.eye(3)).ravel(); q[26:29] = r; return s._add(q, k, op)
    def quader(s, p, h, f=0.02, dreh=None, k=None, op=0): q = np.zeros(S3.SP); q[0] = 2; q[1:4] = p; q[17:26] = (dreh if isinstance(dreh, np.ndarray) else rot(*dreh) if dreh is not None else np.eye(3)).ravel(); q[26:29] = h; q[32] = f; return s._add(q, k, op)
    def dazu(s, fn, op=0, k=None): s.extra.append((fn, op, s.k if k is None else k)); return s   # eigene Abstandsformel; op 0 dazu, 1 abziehen, 2 schneiden
    def kamm(s, f, hoch, scharf=0.8, streck=0.06, saat=3):   # Haarrillen entlang der nächstgelegenen Strähne
        s.fertig(); ix = np.arange(len(s.Qa)); s.fein = lambda P: np.concatenate([(lambda p: hoch * S3.straehnen(p, S3.einzeln(p, s.Qa).astype(np.float64), s.Qa, ix, f, streck, saat, 2, scharf))(P[i:i + 60000]) for i in range(0, len(P), 60000)]) if len(P) else np.zeros(0); return s
    def fertig(s): s.Qa = np.array(s.Q) if s.Q else np.zeros((0, S3.SP)); return s
    lage = None   # (Ort, Drehung, Größe): das Teil ist in eigenen Maßen beschrieben (Drehung nur um die x-Achse, wenn gespiegelt)
    def lokal(s, P): return P if s.lage is None else (P - s.lage[0]) @ s.lage[1] / s.lage[2]
    def f(s, P):
        if s.lage is not None: l, s.lage = s.lage, None; d = s.f((np.asarray(P, float) - l[0]) @ l[1] / l[2]) * l[2]; s.lage = l; return d
        P = np.array(P, float); P[:, 0] = np.abs(P[:, 0]) if s.spiegel else P[:, 0]; d = S3.werte(P, s.Qa) if len(s.Qa) else np.full(len(P), 1e3)
        for fn, op, k in s.extra: e = fn(P); d = smin(d, e, k) if op == 0 else -smin(-d, e, k) if op == 1 else -smin(-d, -e, k)
        return d - s.grob(P) if s.grob else d
    def grad(s, P, e): K = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], float); return norm(sum(k * s.f(P + e * k)[:, None] for k in K))
    def drauf(s, P, e=0.002, n=3, weit=0.03):
        for _ in range(n): P = P - s.grad(P, e) * np.clip(s.f(P), -weit, weit)[:, None]
        return P
    def kasten(s):
        lo, hi = [], []
        for q in s.Qa:
            if q[30] > 0.5: continue
            if q[0] < 0.5: r = max(q[7], q[8]) * max(1, q[9], q[10]); lo.append(np.minimum(q[1:4], q[4:7]) - r); hi.append(np.maximum(q[1:4], q[4:7]) + r)
            else: R = np.abs(q[17:26].reshape(3, 3)) @ q[26:29]; lo.append(q[1:4] - R); hi.append(q[1:4] + R)
        if getattr(s, 'rahmen', None) is not None: lo.append(V3(*s.rahmen[0])); hi.append(V3(*s.rahmen[1]))
        lo, hi = np.min(lo, 0) - 0.05, np.max(hi, 0) + 0.05
        if s.lage is not None:
            if s.spiegel: lo[0] = min(lo[0], -hi[0])
            E = np.array([[a, b, c] for a in (lo[0], hi[0]) for b in (lo[1], hi[1]) for c in (lo[2], hi[2])]) * s.lage[2] @ s.lage[1].T + s.lage[0]; lo, hi = E.min(0), E.max(0)
        return lo, hi
    def netz(s):
        """Feines Netz: grob abtasten, nur nahe der Fläche fein rechnen."""
        from skimage.measure import marching_cubes
        lo, hi = s.kasten(); v = s.vox
        if s.spiegel: hi[0] = max(hi[0], -lo[0]); lo[0] = -3 * v
        B = 6; n = (np.ceil((hi - lo) / (v * B)).astype(int) + 1); gr = [lo[i] + (np.arange(n[i]) + 0.5) * v * B - 0.5 * v for i in range(3)]; G = np.stack(np.meshgrid(*gr, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([s.f(G[i:i + 400000]) for i in range(0, len(G), 400000)]); nah = np.abs(d) < v * B * 1.35 + (0.02 if s.grob or s.extra else 0)
        A = np.repeat(np.repeat(np.repeat(np.where(d > 0, 1.0, -1.0).astype(np.float32).reshape(n), B, 0), B, 1), B, 2); ix = np.argwhere(nah.reshape(n)); o = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing='ij'), -1).reshape(-1, 3)
        for i in range(0, len(ix), 4000): J = (ix[i:i + 4000, None] * B + o[None]).reshape(-1, 3); A[J[:, 0], J[:, 1], J[:, 2]] = s.f(lo + J * v)
        A = np.pad(A, 1, constant_values=1.0); P, F, _, _ = marching_cubes(A, 0.0); P = lo + (P - 1) * v; return P, F


def zusammen(P, F, e=1e-5):   # gleiche Punkte verschmelzen, leere Dreiecke weg
    k, i = np.unique(np.round(P / e).astype(np.int64), axis=0, return_index=True); _, inv = np.unique(np.round(P / e).astype(np.int64), axis=0, return_inverse=True); F = inv.reshape(-1)[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; return P[i], F

def halb(P, F, e):   # Netz an x = 0 abschneiden, rechte Hälfte behalten
    P = P.copy(); P[np.abs(P[:, 0]) < e, 0] = 0; o = []; neu = {}; L = [*P]
    def schnitt(a, b):
        k = (min(a, b), max(a, b))
        if k not in neu: t = P[a, 0] / (P[a, 0] - P[b, 0]); q = P[a] + t * (P[b] - P[a]); q[0] = 0; neu[k] = len(L); L.append(q)
        return neu[k]
    x = P[:, 0]; m = x[F]; ganz = (m >= 0).all(1) & (m > 0).any(1); o += F[ganz].tolist()
    for f in F[~ganz & (m > 0).any(1)]:
        R = []
        for i in range(3):
            a, b = f[i], f[(i + 1) % 3]
            if x[a] >= 0: R.append(a)
            if x[a] * x[b] < 0: R.append(schnitt(a, b))
        o += [[R[0], R[i], R[i + 1]] for i in range(1, len(R) - 1)]
    P, F = np.array(L), np.array(o); u, inv = np.unique(F, return_inverse=True); return P[u], inv.reshape(-1, 3)


class Werk:
    """Alle Figuren einer Arena: {Name: [Teil, …]}; ein Bild für alle."""
    def __init__(s, figuren, boden=None): s.fig = figuren; s.boden = boden or {}; [t.fertig() for T in figuren.values() for t in T]
    def bauen(s, dreiecke, still=False):
        """dreiecke = {Figur: Anzahl (ganze Figur, nach dem Spiegeln)}"""
        import fast_simplification as fs
        s.V, s.F, s.T, s.G = [], [], [], []; ab = 0; nr = 0; s.teile = []; s.namen = list(s.fig)
        for gi, (name, T) in enumerate(s.fig.items()):
            z0 = time.time(); roh = getattr(s, 'roh', {}).get(name)
            if roh is None:
                roh = [t.netz() for t in T]; s.roh = {**getattr(s, 'roh', {}), name: roh}
                # im Inneren anderer Teile verborgene Dreiecke fallen weg
                for i, t in enumerate(T):
                    P, F = roh[i]; innen = np.zeros(len(P), bool)
                    for j, u in enumerate(T):
                        if j != i: lo, hi = u.kasten(); lo[0] = min(lo[0], -hi[0]) if u.spiegel else lo[0]; q = np.where(((P > lo) & (P < hi)).all(1))[0]; innen[q] |= u.f(P[q]) < -1.5 * t.vox
                    if name in s.boden: innen |= P[:, 1] < s.boden[name] - 0.02
                    F = F[~innen[F].all(1)]; w, inv = np.unique(F, return_inverse=True); roh[i] = (P[w], inv.reshape(-1, 3)) if len(F) else (np.zeros((0, 3)), np.zeros((0, 3), int))
            fl = [np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1).sum() / 2 * (2 if t.spiegel else 1) if len(F) else 0 for t, (P, F) in zip(T, roh)]; w = np.array([t.anteil for t in T]) * np.array(fl) ** 0.6; ziel = dreiecke[name] * w / w.sum()
            for t, (P, F), z in zip(T, roh, ziel):
                if not len(F): continue
                z = int(max(z / (2 if t.spiegel else 1), 16)); Pm, Fm = P, F
                if t.spiegel:   # ganze Form vereinfachen, damit die Mitte sauber bleibt
                    Ph, Fh = halb(P, F, 0.2 * t.vox); Q = Ph * [-1, 1, 1]; Pm, Fm = zusammen(np.vstack([Ph, Q]), np.vstack([Fh, Fh[:, ::-1] + len(Ph)])); z *= 2
                if len(Fm) > z: Pm, Fm = fs.simplify(Pm.astype(np.float32), Fm.astype(np.int32), target_count=z, agg=4); Pm = Pm.astype(float)
                Pm = t.drauf(Pm, 0.25 * t.vox, 2, 0.6 * t.vox)
                if t.spiegel: Pm, Fm = halb(Pm, Fm.astype(int), 0.4 * t.vox)
                Pm, Fm = zusammen(Pm, Fm); s.V.append(Pm); s.F.append(Fm + ab); s.T.append(np.full(len(Fm), nr)); s.G.append(np.full(len(Fm), gi)); ab += len(Pm); s.teile.append(t); nr += 1
            if not still: print(f'  {name}: {sum(len(f) * (2 if s.teile[k[0]].spiegel else 1) for f, k, g in zip(s.F, s.T, s.G) if g[0] == gi)} Dreiecke, {time.time() - z0:.0f} s', flush=True)
        s.V, s.F, s.T, s.G = map(np.concatenate, (s.V, s.F, s.T, s.G)); tv = np.zeros(len(s.V), int); tv[s.F] = s.T[:, None]; s.tv = tv; s.N = np.zeros_like(s.V); fn = np.cross(s.V[s.F[:, 1]] - s.V[s.F[:, 0]], s.V[s.F[:, 2]] - s.V[s.F[:, 0]])
        for i in range(3): np.add.at(s.N, s.F[:, i], fn)
        sp = np.array([t.spiegel for t in s.teile])[tv]; s.N[(s.V[:, 0] == 0) & sp, 0] = 0; s.N = norm(s.N)
        for i, t in enumerate(s.teile): m = tv == i; g = t.grad(s.V[m], 0.7 * t.vox); s.N[m] = norm(s.N[m] * 0.5 + g * 0.5)
        s.N[(s.V[:, 0] == 0) & sp, 0] = 0; s.N = norm(s.N); return s

    def abwickeln(s, n):
        import xatlas
        at = xatlas.Atlas(); co = xatlas.ChartOptions(); co.max_iterations = 2; co.normal_seam_weight = 1.0; co.max_cost = 3.0; px = np.array([t.px for t in s.teile])[s.tv]; at.add_mesh((s.V * px[:, None]).astype(np.float32), s.F.astype(np.uint32), s.N.astype(np.float32)); po = xatlas.PackOptions(); po.resolution = n; po.padding = max(2, n // 512); po.bilinear = True; po.bruteForce = False; at.generate(co, po)
        vm, ix, uv = at[0]; uv = uv * np.array([at.width, at.height]) / max(at.width, at.height); s.V, s.N, s.tv, s.F, s.UV = s.V[vm], s.N[vm], s.tv[vm], ix.astype(np.int64), uv; s.T = s.tv[s.F[:, 0]]; g = np.zeros(len(s.teile), int); k = 0
        for gi, T in enumerate(s.fig.values()):
            for t in T:
                if k < len(s.teile) and s.teile[k] is t: g[k] = gi; k += 1
        s.G = g[s.T]; s.nutzung = at.utilization if not isinstance(at.utilization, (list, tuple)) else at.utilization[0]; return s

    def ganz(s, gi):   # Figur mit gespiegelter Hälfte
        m = s.G == gi; F = s.F[m]; sp = np.array([t.spiegel for t in s.teile])[s.T[m]]; V, N, U = s.V, s.N, s.UV; n = len(V); A = np.vstack([F, F[sp][:, ::-1] + n]); V2, N2, U2 = np.vstack([V, V * [-1, 1, 1]]), np.vstack([N, N * [-1, 1, 1]]), np.vstack([U, U]); u, inv = np.unique(A, return_inverse=True); return V2[u], N2[u], U2[u], inv.reshape(-1, 3)

    def backen(s, n, strahlen=40, weit=0.9):
        z0 = time.time(); tid = np.full((n, n), -1, np.int64); B = np.zeros((n, n, 3), np.float32); S3.raster(s.UV, s.F, n, tid, B); y, x = np.where(tid >= 0); t = tid[y, x]; b = np.maximum(B[y, x].astype(float), 0); b /= b.sum(1, keepdims=True); f = s.F[t]; ip = lambda A: np.einsum('nc,ncd->nd', b, A[f]); P, N = ip(s.V), norm(ip(s.N)); teil = s.T[t]; C, E, ND = np.ones_like(P), np.zeros_like(P), N.copy(); g = s.G[t]
        # Umgebungsschatten aus dem ganzen Standbild (mit Standfläche)
        from embreex import rtcore_scene as rtcs; from embreex.mesh_construction import TriangleMesh
        AO = np.ones(len(P)); PP = P.copy()
        for i, te in enumerate(s.teile): m = teil == i; PP[m] = te.drauf(P[m], 0.0015, 2, 0.03)
        for i, te in enumerate(s.teile):   # dünne Bleche: Punkte, die auf der Innenseite landen, nach außen holen
            m = np.where(teil == i)[0]
            for weit_ in (0.025, 0.05):
                m = m[(te.grad(PP[m], 0.002) * N[m]).sum(1) < 0.15] if len(m) else m
                if len(m): PP[m] = te.drauf(P[m] + N[m] * weit_, 0.0015, 4, 0.03)
        for gi, name in enumerate(s.namen):
            m = g == gi
            if not m.any(): continue
            V, _, _, F = s.ganz(gi); bo = s.boden.get(name); sc = rtcs.EmbreeScene(); TriangleMesh(sc, V[F].astype(np.float32))
            if bo is not None: TriangleMesh(sc, np.array([[[-9, bo, -9], [-9, bo, 9], [9, bo, 9]], [[-9, bo, -9], [9, bo, 9], [9, bo, -9]]], np.float32))
            O, Nn = PP[m] + N[m] * 0.012, N[m]; r = np.random.default_rng(5); k = np.arange(strahlen) + 0.5; ph = TAU * k * 0.61803398875; z = np.sqrt(1 - k / strahlen * 0.97); st = np.stack([np.cos(ph) * np.sqrt(1 - z * z), np.sin(ph) * np.sqrt(1 - z * z), z], 1); a = np.where(np.abs(Nn[:, :1]) > 0.9, [0, 1.0, 0], [1.0, 0, 0]); X = norm(np.cross(a, Nn)); Y = np.cross(Nn, X); w = r.uniform(0, TAU, len(Nn)); c, q = np.cos(w)[:, None], np.sin(w)[:, None]; X, Y = X * c + Y * q, Y * c - X * q; o = np.zeros(len(O))
            for d in st: h = sc.run(O.astype(np.float32), (X * d[0] + Y * d[1] + Nn * d[2]).astype(np.float32), query='DISTANCE'); o += np.where(h > weit, 1.0, np.clip(h / weit, 0, 1) ** 0.7)
            AO[m] = np.clip(o / strahlen * 1.08, 0, 1)
        A = np.zeros((n, n)); W = np.zeros((n, n)); A[y, x] = AO; W[y, x] = 1; from scipy.ndimage import uniform_filter; AO = np.clip((uniform_filter(A, 3) / np.maximum(uniform_filter(W, 3), 1e-6))[y, x], 0, 1)
        for i, te in enumerate(s.teile):
            m = teil == i
            if not m.any(): continue
            p = PP[m]; Q = p.copy(); Q[:, 0] = np.abs(Q[:, 0]) if te.spiegel else Q[:, 0]; Q = te.lokal(Q); mg = 1.0 if te.lage is None else te.lage[2]; nn = te.grad(p, 0.0025); r1, r2 = 0.02, 0.05; K = np.vstack([np.eye(3), -np.eye(3)]); kr = lambda r: np.clip((sum(te.f(p + k * r) for k in K) - 6 * te.f(p)) / r, -2, 2); hoch = te.fein(Q) if te.fein else np.zeros(len(p)); st = te.stoff
            q = dict(P=Q, N=nn, ao=AO[m], kante=kr(r1), weitkante=kr(r2), h=hoch); farbe, h2, glut = st(q); C[m] = farbe; E[m] = glut if glut is not None else 0
            def hf(p_): p_ = p_.copy(); p_[:, 0] = np.abs(p_[:, 0]) if te.spiegel else p_[:, 0]; p_ = te.lokal(p_); return mg * ((te.fein(p_) if te.fein else 0) + h2(p_))
            e = 0.0014; K4 = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], float) * e; dh = sum(k[None] * hf(p + k)[:, None] for k in K4) / (4 * e * e); dh = dh - nn * (dh * nn).sum(1, keepdims=True); l = np.linalg.norm(dh, axis=1, keepdims=True); dh = dh * np.minimum(1, 1.6 / np.maximum(l, 1e-6)); ND[m] = norm(nn - dh)
        e1, e2 = s.V[s.F[:, 1]] - s.V[s.F[:, 0]], s.V[s.F[:, 2]] - s.V[s.F[:, 0]]; a1, a2 = s.UV[s.F[:, 1]] - s.UV[s.F[:, 0]], s.UV[s.F[:, 2]] - s.UV[s.F[:, 0]]; de = a1[:, 0] * a2[:, 1] - a2[:, 0] * a1[:, 1]; de = np.where(np.abs(de) < 1e-14, 1e-14, de); TT = ((e1 * a2[:, 1:2] - e2 * a1[:, 1:2]) / de[:, None])[t]; BB = ((e2 * a1[:, :1] - e1 * a2[:, :1]) / de[:, None])[t]
        T1 = norm(TT - N * (TT * N).sum(1, keepdims=True)); hand = np.sign((np.cross(N, T1) * BB).sum(1, keepdims=True)); B1 = np.cross(N, T1) * np.where(hand == 0, 1, hand); tn = norm(np.stack([(ND * T1).sum(1), -(ND * B1).sum(1), np.maximum((ND * N).sum(1), 0.12)], 1))
        voll = tid >= 0; from scipy.ndimage import distance_transform_edt; ixy = distance_transform_edt(~voll, return_distances=False, return_indices=True)
        def bild(W_): A = np.zeros((n, n, 3)); A[y, x] = W_; return A[ixy[0], ixy[1]]
        s.farbe, s.relief, s.glut = bild(srgb(C)), bild(tn * 0.5 + 0.5), bild(srgb(E)); s.backzeit = time.time() - z0; return s

    def glb(s, datei, stoffname, n, guete=(88, 88, 92), glutn=None, lage=None):
        from PIL import Image
        def w(A, k, g): i = Image.fromarray((np.clip(A, 0, 1) * 255 + 0.5).astype(np.uint8)); i = i.resize((k, k), Image.LANCZOS) if k != i.width else i; b = io.BytesIO(); i.save(b, 'WEBP', quality=g, method=6); return b.getvalue()
        J = dict(asset=dict(version='2.0', generator='statue.py'), extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp'], scene=0, scenes=[dict(nodes=list(range(len(s.namen))))], nodes=[], meshes=[], accessors=[], bufferViews=[], samplers=[dict(magFilter=9729, minFilter=9987)], textures=[], images=[], materials=[dict(name=stoffname, doubleSided=True, emissiveFactor=[1, 1, 1], emissiveTexture=dict(index=0), normalTexture=dict(index=1), pbrMetallicRoughness=dict(baseColorTexture=dict(index=2), metallicFactor=0, roughnessFactor=0.9))]); B = bytearray()
        def sicht(b, ziel=None): B.extend(b'\0' * (-len(B) % 4)); J['bufferViews'].append({**dict(buffer=0, byteOffset=len(B), byteLength=len(b)), **(dict(target=ziel) if ziel else {})}); B.extend(b); return len(J['bufferViews']) - 1
        def acc(A, ct, ty, ziel, mm=False): J['accessors'].append({**dict(bufferView=sicht(A.tobytes(), ziel), componentType=ct, count=len(A) if ty != 'SCALAR' else A.size, type=ty), **(dict(min=A.min(0).tolist(), max=A.max(0).tolist()) if mm else {})}); return len(J['accessors']) - 1
        for gi, name in enumerate(s.namen):
            V, N, U, F = s.ganz(gi); o, g = (lage or {}).get(name, ((0, 0, 0), 1.0)); V = V * g + np.array(o, float); ix = acc(F.astype(np.uint32 if len(V) > 65535 else np.uint16).ravel(), 5125 if len(V) > 65535 else 5123, 'SCALAR', 34963); at = dict(POSITION=acc(V.astype(np.float32), 5126, 'VEC3', 34962, True), NORMAL=acc(N.astype(np.float32), 5126, 'VEC3', 34962), TEXCOORD_0=acc(U.astype(np.float32), 5126, 'VEC2', 34962)); J['meshes'].append(dict(name=name, primitives=[dict(attributes=at, indices=ix, material=0)])); J['nodes'].append(dict(mesh=gi, name=name))
        for k, (bn, A, g, m) in enumerate((('glut', s.glut, guete[2], glutn or n // 2), ('relief', s.relief, guete[1], n), ('farbe', s.farbe, guete[0], n))): J['images'].append(dict(bufferView=sicht(w(A, m, g)), mimeType='image/webp', name=f'{stoffname}_{bn}')); J['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=k))))
        B.extend(b'\0' * (-len(B) % 4)); J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(datei, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); return os.path.getsize(datei)

    def schau(s, datei, blicke, gr=(700, 860), ton=((1.0, 0.95, 0.88), (0.42, 0.47, 0.58)), glutkraft=1.0, netz=False):
        """Schnelle Vorschau ohne Spiel. blicke = [(Figur, von, nach, Brennweite in Grad)]"""
        from embreex import rtcore_scene as rtcs; from embreex.mesh_construction import TriangleMesh; from PIL import Image; O = []; n = s.farbe.shape[0]; fl = s.farbe ** 2.2; gl = s.glut ** 2.2
        for name, von, nach, fov in blicke:
            V, N, U, F = s.ganz(s.namen.index(name)); sc = rtcs.EmbreeScene(); TriangleMesh(sc, V[F].astype(np.float32)); w, h = 2 * gr[0], 2 * gr[1]; von, nach = V3(*von), V3(*nach); b = norm(nach - von); r = norm(np.cross(b, [0, 1, 0])); u = np.cross(r, b); k = np.tan(np.radians(fov / 2)); X, Y = np.meshgrid((np.arange(w) + 0.5 - w / 2) / (h / 2) * k, (h / 2 - np.arange(h) - 0.5) / (h / 2) * k); D = norm(b + X[..., None] * r + Y[..., None] * u).reshape(-1, 3); q = sc.run(np.tile(von, (len(D), 1)).astype(np.float32), D.astype(np.float32), output=1); pid = np.asarray(q['primID']).astype(int); m = pid >= 0; I = np.tile(np.array([0.10, 0.11, 0.14]), (len(D), 1)); f = F[pid[m]]; bu, bv = np.asarray(q['u'])[m], np.asarray(q['v'])[m]; ba = np.stack([1 - bu - bv, bu, bv], 1); ip = lambda A: np.einsum('nc,ncd->nd', ba, A[f]); uv = ip(U); nn = norm(ip(N)); xi = np.clip((uv * n).astype(int), 0, n - 1); C = fl[xi[:, 1], xi[:, 0]]; E = gl[xi[:, 1], xi[:, 0]]; R = s.relief[xi[:, 1], xi[:, 0]] * 2 - 1
            e1, e2 = V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]; a1, a2 = U[f[:, 1]] - U[f[:, 0]], U[f[:, 2]] - U[f[:, 0]]; de = a1[:, 0] * a2[:, 1] - a2[:, 0] * a1[:, 1]; de = np.where(np.abs(de) < 1e-14, 1e-14, de); T = (e1 * a2[:, 1:2] - e2 * a1[:, 1:2]) / de[:, None]; B = (e2 * a1[:, :1] - e1 * a2[:, :1]) / de[:, None]; T = norm(T - nn * (T * nn).sum(1, keepdims=True)); ha = np.sign((np.cross(nn, T) * B).sum(1, keepdims=True)); B = np.cross(nn, T) * ha; nn = norm(T * R[:, :1] - B * R[:, 1:2] + nn * R[:, 2:3])
            L1, L2 = norm(V3(0.45, 0.75, 0.6)), norm(V3(-0.8, 0.15, 0.5)); l = np.maximum(nn @ L1, 0)[:, None] * V3(*ton[0]) * 1.5 + np.maximum(nn @ L2, 0)[:, None] * 0.35 + (0.65 + 0.35 * nn[:, 1:2]) * V3(*ton[1]); J = C * l + E * glutkraft; J[(np.cross(e1, e2) * D[m]).sum(1) > 0] = [1, 0, 1]; I[m] = J; I = np.clip(I, 0, 1) ** (1 / 2.2)
            if netz: rand = ba.min(1) < 0.03; J = I[m]; J[rand] = J[rand] * 0.4 + 0.1; I[m] = J
            O.append(I.reshape(h // 2, 2, w // 2, 2, 3).mean((1, 3)))
        Image.fromarray((np.hstack(O) * 255).astype(np.uint8)).save(datei, quality=90)


def ausgeben(nr, figuren, lage, pc, quest, blicke, boden=None):
    """figuren = {Name: Funktion}; lage = {Name: (Versatz, Größe)} gegenüber dem Baustein; pc/quest = Dreiecke je Figur. SCHNELL=1: nur Vorschau. NUR=<Name>: nur diese Figur (Vorschau)."""
    aus = os.environ.get('AUS', '.'); nur = os.environ.get('NUR'); figuren = {k: v() for k, v in figuren.items() if not nur or nur in k}; w = Werk(figuren, boden or {k: 0.0 for k in figuren}); schnell = os.environ.get('SCHNELL')
    for art, tri, n in ((('', pc, int(os.environ.get('BILD', 1024))),) if schnell else (('', pc, 2048), ('_mobil', quest, 1024))):
        z = time.time(); w.bauen(tri); w.abwickeln(n); w.backen(n, 24 if schnell else 48)
        if not art or not schnell: [w.schau(f'{aus}/{k}_{nr}{art}.jpg', [b for b in l if b[0] in figuren]) for k, l in blicke.items() if any(b[0] in figuren for b in l)]
        if not schnell: g = w.glb(f'{aus}/a{nr}_figuren{art}.glb', f'AR{nr}_Figuren', n, (86, 84, 90) if not art else (84, 82, 88), n // 2, lage); print(f'a{nr}_figuren{art}.glb {g // 1024} KB roh, Bildnutzung {w.nutzung:.2f}, {time.time() - z:.0f} s', flush=True)


# ------------------------------------------------------------------ Stoffe: q -> (Farbe linear, Höhenformel, Glut)
def mischen(a, b, t): t = t[:, None] if t.ndim == 1 else t; return a * (1 - t) + b * t
def stein(dunkel, mittel, hell, adern=None, f=1.0, saat=3, rau=1.0, kante=0.5, fuge=0.75, patina=None, schmutz=0.35):
    """Gehauener Stein: Wolken, Adern, Meißelspuren, abgestoßene helle Kanten, dunkle Fugen."""
    D, M_, H = lin(dunkel), lin(mittel), lin(hell); hf = lambda P: rau * (0.0035 * nz(P, 7 * f, saat, 4) + 0.0016 * nz(P, 34 * f, saat + 4, 3) - 0.0030 * np.clip(1 - (lambda z: (z[:, 1] - z[:, 0]) * 7)(zellen(P + 0.05 * nz(P, 3 * f, 9, 2)[:, None], 1.7 * f, saat)), 0, 1) ** 3)
    def fn(q):
        P = q['P']; w = 0.5 + 0.5 * nz(P, 1.6 * f, saat, 5); k = 0.5 + 0.5 * nz(P, 11 * f, saat + 2, 4); t = np.clip(0.62 * w + 0.38 * k, 0, 1); c = mischen(mischen(np.tile(D, (len(P), 1)), M_, stufe(t, 0.0, 0.52)), H, stufe(t, 0.48, 1.05))
        if adern: a = np.abs(nz(P + 0.22 * nz(P, 1.3 * f, 21, 3)[:, None], 1.25 * f, saat + 8, 4)); c = mischen(c, lin(adern), np.clip(1 - a * 16, 0, 1) * 0.75)
        ka = stufe(q['kante'], 0.10, 0.55) * (0.6 + 0.6 * k); c = mischen(c, np.clip(H * 1.35, 0, 1), np.clip(ka * kante, 0, 1)); hohl = np.clip(stufe(-q['kante'], 0.05, 0.55) * 0.7 + stufe(-q['weitkante'], 0.05, 0.6) * 0.5, 0, 1); c = mischen(c, lin(patina) if patina else D * 0.35, hohl * fuge); c = c * (1 - schmutz * (1 - q['ao'][:, None]) * 0.8); return c * (0.30 + 0.70 * q['ao'][:, None] ** 1.2) * (0.90 + 0.12 * q['N'][:, 1:2]), hf, None
    return fn
def metall(dunkel, mittel, hell, saat=5, f=1.0, beule=1.0, patina=None, glanz=0.8):
    """Gegossenes Metall: Hammerspuren, in den Tiefen dunkel oder grünspanig, Kanten blank."""
    D, M_, H = lin(dunkel), lin(mittel), lin(hell); hf = lambda P: beule * (0.0016 * nz(P, 9 * f, saat, 3) + 0.0010 * np.clip(zellen(P, 16 * f, saat)[:, 0], 0, 1) + 0.0004 * nz(P, 60 * f, saat + 1, 2))
    def fn(q):
        P = q['P']; k = 0.5 + 0.5 * nz(P, 5 * f, saat, 4); r = 0.5 + 0.5 * nz(P, 26 * f, saat + 3, 3); c = mischen(np.tile(M_ * 0.80, (len(P), 1)), M_ * 1.12, k); c = mischen(c, D, stufe(r, 0.62, 0.95) * 0.35); hohl = np.clip(stufe(-q['kante'], 0.04, 0.45) + 0.6 * stufe(-q['weitkante'], 0.05, 0.5) + 0.7 * (1 - q['ao']) ** 1.5, 0, 1); c = mischen(c, lin(patina) if patina else D, hohl * 0.85); c = mischen(c, H, np.clip(stufe(q['kante'], 0.10, 0.6) * glanz + 0.20 * stufe(q['N'][:, 1], 0.2, 0.95), 0, 1)); return c * (0.34 + 0.66 * q['ao'][:, None] ** 1.1), hf, None
    return fn
def kristall(dunkel, mittel, hell, glut=None, kraft=0.3, saat=7, f=1.0):
    D, M_, H = lin(dunkel), lin(mittel), lin(hell); hf = lambda P: 0.0006 * nz(P, 18 * f, saat, 2)
    def fn(q):
        P = q['P']; w = 0.5 + 0.5 * nz(P * [1, 0.35, 1], 6 * f, saat, 3); r = np.clip(1 - np.abs(nz(P * [1, 0.3, 1], 9 * f, saat + 2, 3)) * 7, 0, 1); c = mischen(mischen(np.tile(D, (len(P), 1)), M_, stufe(w, 0.15, 0.6)), H, stufe(w, 0.6, 0.95) * 0.7 + r * 0.35); k = stufe(q['kante'], 0.10, 0.5); c = mischen(c, H * 1.1, k * 0.8); return c * (0.45 + 0.55 * q['ao'][:, None]), hf, (lin(glut) * (kraft * (0.45 + 0.4 * w + 0.5 * k + 0.4 * r))[:, None] if glut else None)
    return fn
def leucht(farbe, grund='#101010', kraft=1.0, saat=9):
    return lambda q: (np.tile(lin(grund), (len(q['P']), 1)), lambda P: 0 * P[:, 0], lin(farbe) * (kraft * (0.80 + 0.20 * nz(q['P'], 14, saat, 2)))[:, None])


# ------------------------------------------------------------------ Abstandsformeln für besondere Formen (P: n×3 -> Abstand)
def lok(P, c, R=None): p = P - np.asarray(c, float); return p if R is None else p @ R
def ell(p, r): r = np.asarray(r, float); a = np.linalg.norm(p / r, axis=1); b = np.linalg.norm(p / r ** 2, axis=1); return a * (a - 1) / np.maximum(b, 1e-9)
def schale(c, r, dick, dreh=(0, 0, 0), ab=0.0, bis=9.0):   # dünne Haube: Ellipsoidhaut zwischen zwei Höhen
    R = rot(*dreh); return lambda P: (lambda p: np.maximum(np.maximum(np.abs(ell(p, r)) - dick, ab - p[:, 1]), p[:, 1] - bis))(lok(P, c, R))
def umlauf(radius, y0, y1, dick=None, sz=1.0, c=(0, 0, 0), mal=0.8):   # Drehkörper um y mit Halbmesser radius(y), in z gestaucht; dick: nur eine Wand
    def fn(P): p = P - np.asarray(c, float); r = np.hypot(p[:, 0], p[:, 2] / sz); d = (r - radius(p[:, 1])) * min(1, sz) * mal; d = np.abs(d) - dick if dick else d; return np.maximum(np.maximum(d, y0 - p[:, 1]), p[:, 1] - y1)
    return fn
def kris(fuss, richt, r, l, spitz=1.6, n=6, saat=0, tief=0.05):   # Kristall: n-seitige Säule mit schiefer Spitze
    a = norm(V3(*richt)); u = norm(np.cross(a, V3(0.31, 0.2, 0.9))); v = np.cross(a, u); g = np.random.default_rng(saat); w = TAU * (np.arange(n) + g.uniform(-0.12, 0.12, n)) / n; rr = r * g.uniform(0.85, 1.1, n); tp = V3(*fuss) + a * l + u * g.uniform(-.25, .25) * r + v * g.uniform(-.25, .25) * r; Nn = np.cos(w)[:, None] * u + np.sin(w)[:, None] * v; Ns = norm(Nn * spitz * g.uniform(0.8, 1.25, n)[:, None] + a); Nn = norm(Nn + 0.10 * a)
    def fn(P): p = P - V3(*fuss); return np.maximum(np.maximum((p @ Nn.T - rr).max(1), ((P - tp) @ Ns.T).max(1)), -(p @ a) - tief)
    return fn
def strecken(p, L): d = np.full(len(p), 9.0); [np.minimum(d, (lambda a, b: np.linalg.norm(p - a - np.clip((p - a) @ (b - a) / max((b - a) @ (b - a), 1e-9), 0, 1)[:, None] * (b - a), axis=1))(np.array(s[:2], float), np.array(s[2:4], float)), out=d) for s in L]; return d   # 2D-Strichzeichnung [(x0, y0, x1, y1), …]
def praege(L, r, z0, z1, ebene=lambda P: (P[:, :2], P[:, 2])):   # Strichzeichnung mit Dicke r als Körper zwischen z0 und z1
    return lambda P: (lambda q: np.maximum(np.maximum(strecken(q[0], L) - r, z0 - q[1]), q[1] - z1))(ebene(P))
def flocke(R, mitte=(0, 0)):   # Schneeflocke aus Strichen
    L = []
    for i in range(6):
        w = TAU * i / 6 + TAU / 12; c, s = np.cos(w), np.sin(w); f = lambda r, a: (mitte[0] + r * np.cos(w + a), mitte[1] + r * np.sin(w + a)); L.append((*mitte, *f(R, 0)))
        for t, l in ((0.42, 0.30), (0.66, 0.26)): a0 = V3(*f(R * t, 0)); [L.append((*a0, *(a0 + R * l * V3(np.cos(w + q), np.sin(w + q))))) for q in (0.95, -0.95)]
    return L
RUNEN = {'h': [(-.3, -.5, -.3, .5), (.3, -.5, .3, .5), (-.3, .18, .3, -.18)], 'k': [(.25, .5, -.25, 0), (-.25, 0, .25, -.5)], 'u': [(-.3, -.5, -.3, .5), (-.3, .5, .3, .15), (.3, .15, .3, -.5)], 'a': [(-.2, -.5, -.2, .5), (-.2, .5, .3, .25), (-.2, .15, .3, -.1)], 'g': [(-.35, -.5, .35, .5), (-.35, .5, .35, -.5)], 'r': [(-.25, -.5, -.25, .5), (-.25, .5, .25, .25), (.25, .25, -.25, 0), (-.25, 0, .3, -.5)],
         't': [(0, -.5, 0, .5), (0, .5, -.32, .18), (0, .5, .32, .18)], 'o': [(0, .5, -.3, .15), (0, .5, .3, .15), (-.3, .15, .3, -.5), (.3, .15, -.3, -.5)], 'n': [(0, -.5, 0, .5), (-.28, .14, .28, -.14)], 'm': [(-.32, -.5, -.32, .5), (.32, -.5, .32, .5), (-.32, .5, .32, 0), (.32, .5, -.32, 0)], 'b': [(-.25, -.5, -.25, .5), (-.25, .5, .25, .25), (.25, .25, -.25, 0), (-.25, 0, .25, -.25), (.25, -.25, -.25, -.5)], 'z': [(0, -.5, 0, .5), (0, .05, -.32, .42), (0, .05, .32, .42)]}
def runenzeile(wort, gr, abstand, mitte=(0, 0), senkrecht=True): m = (len(wort) - 1) / 2; return [(mitte[0] + a * gr + (0 if senkrecht else (i - m) * abstand), mitte[1] + b * gr + ((m - i) * abstand if senkrecht else 0), mitte[0] + c * gr + (0 if senkrecht else (i - m) * abstand), mitte[1] + d * gr + ((m - i) * abstand if senkrecht else 0)) for i, w in enumerate(wort) for a, b, c, d in RUNEN[w]]

def auf(teil, L, r, hoch, tief=0.02, vorn=0.0, spiegeln=True):   # Zierrat, der einer Fläche folgt: Strichzeichnung (x, y) auf der Vorderseite von "teil"
    teil.fertig(); return lambda P: (lambda f: np.maximum(np.maximum(strecken(np.c_[np.abs(P[:, 0]), P[:, 1]] if spiegeln else P[:, :2], L) - r, f - hoch), np.maximum(-f - tief, vorn - P[:, 2])))(teil.f(P))
def bueschel(s, wo, richt, n, laenge, dick, saat=1, k=0.02, haengt=0.5):   # Fell: viele spitze Büschel entlang einer Linie wo = [(x, y, z, r)]; richt(p, a) -> Richtung
    g = np.random.default_rng(saat); W = kurve(wo, 8)
    for i in range(n):
        q = W[int(g.uniform(0, len(W) - 1e-6))]; j = min(len(W) - 1, 1 + int(np.argmin(np.linalg.norm(W[:, :3] - q[:3], axis=1)))); t = norm(W[j, :3] - W[j - 1, :3]); a = norm(np.cross(t, [0.1, 1, 0.05])); b = np.cross(a, t); w = g.uniform(0, TAU); d = np.cos(w) * a + np.sin(w) * b
        if richt is not None and not richt(q[:3], d): continue
        l = laenge * g.uniform(0.7, 1.25); f = q[:3] + d * q[3] * 0.72 + t * g.uniform(-.02, .02); m = f + d * l * 0.5 + V3(0, -haengt * l * 0.35, 0); e = m + (d * 0.35 + V3(0, -haengt, 0)) * l * 0.6 + t * g.uniform(-.3, .3) * l; f[0] = max(f[0], 0); s.kette([(*f, dick), (*m, dick * 0.72), (*e, dick * 0.12)], k=k)
    return s

def schuppen(u, v, hoch=0.012):   # überlappende Rundschuppen: u = Breite, v = Höhe in Schuppen; untere Kante steht ab
    h = 0 * u
    for k in (0, 1):
        r = np.floor(v) + k; w = r + 1 - v; x = (u + 0.5 * (r % 2)) % 1.0 - 0.5; rand = np.hypot(x / 0.56, np.maximum(w - 0.75, 0) / 0.72); h = np.maximum(h, (0.35 + 0.42 * w - 0.5 * x * x) * stufe(1 - rand, 0, 0.09))
    return hoch * h
def laengs(P, K):   # Bogenlänge des nächsten Punkts auf der Linie K (stetig)
    a, d = K[:-1, :3], np.diff(K[:, :3], axis=0); l = np.linalg.norm(d, axis=1); s0 = np.r_[0, np.cumsum(l)][:-1]; b, o = np.full(len(P), 1e9), np.zeros(len(P))
    for i in range(len(a)): t = np.clip((P - a[i]) @ d[i] / l[i] ** 2, 0, 1); e = ((P - a[i] - t[:, None] * d[i]) ** 2).sum(1); m = e < b; b[m] = e[m]; o[m] = s0[i] + t[m] * l[i]
    return o
# Stoffe erweitern
def graviert(stoff, maske, farbe, kraft=1.0, tief=0.006, breit=0.004, grund=None):   # maske(P) = Abstand zum Strichrand (innen negativ): eingelassen und leuchtend
    f0 = lambda P: 0 * P[:, 0]; im = lambda P: stufe(-maske(P), -breit, breit)
    def fn(q):
        c, h, g = stoff(q); m = im(q['P']); rand = np.exp(-(np.maximum(maske(q['P']), 0) / 0.022) ** 2); E = (0 if g is None else g) + lin(farbe) * (kraft * m + 0.10 * kraft * rand * (1 - m))[:, None] if kraft else g; c = mischen(c, lin(grund) if grund else c * 0.35, m); return c, (lambda P: h(P) - tief * im(P)), E
    return fn
def bemalt(stoff, maske, farbe, breit=0.004, hoch=0.0015, stark=0.9):   # aufgemaltes oder gesticktes Muster
    im = lambda P: stufe(-maske(P), -breit, breit)
    def fn(q): c, h, g = stoff(q); l = (0.35 + 0.65 * q['ao'])[:, None]; return mischen(c, lin(farbe) * l, im(q['P']) * stark), (lambda P: h(P) + hoch * im(P)), g
    return fn
def belegt(stoff, farbe, ab=0.62, saat=31, dick=0.006, f=1.0):   # Schnee, Asche oder Staub auf allem, was nach oben zeigt
    def fn(q):
        c, h, g = stoff(q); r = nz(q['P'], 4.5 * f, saat, 4); w = stufe(q['N'][:, 1] + 0.28 * r - 0.25 * (1 - q['ao']), ab, ab + 0.16); return mischen(c, lin(farbe) * (0.45 + 0.55 * q['ao'])[:, None], w), h, (g * (1 - w)[:, None] if g is not None else None)
    return fn
def tuch(dunkel, mittel, hell, saat=11, faden=150):
    D, M_, H = lin(dunkel), lin(mittel), lin(hell); hf = lambda P: 0.0014 * nz(P * [1, 0.35, 1], 7, saat, 3) + 0.00025 * np.sin(P[:, 1] * faden * 2) * np.sin((P[:, 0] + P[:, 2]) * faden * 2)
    def fn(q): P = q['P']; k = 0.5 + 0.5 * nz(P * [1, 0.3, 1], 4, saat, 4); c = mischen(mischen(np.tile(D, (len(P), 1)), M_, stufe(k, 0.1, 0.6)), H, np.clip(stufe(k, 0.6, 1) * 0.35 + stufe(q['weitkante'], 0.02, 0.35) * 0.55, 0, 1)); c = mischen(c, D * 0.5, stufe(-q['weitkante'], 0.02, 0.4) * 0.6); return c * (0.32 + 0.68 * q['ao'][:, None]), hf, None
    return fn
def pelz(dunkel, mittel, hell, saat=13, f=1.0, achse=(0, 1, 0), hoch=0.010):
    D, M_, H = lin(dunkel), lin(mittel), lin(hell); a = norm(V3(*achse)); st = lambda P: (lambda q: 0.6 * nz(q, 26 * f, saat, 2) + 0.4 * nz(q, 62 * f, saat + 1, 2))(P - 0.84 * (P @ a)[:, None] * a + 0.03 * nz(P, 5 * f, saat, 2)[:, None]); hf = lambda P: hoch * (0.55 * nz(P, 9 * f, saat + 5, 2) + 0.6 * st(P))
    def fn(q): P = q['P']; s_ = st(P); c = mischen(mischen(np.tile(D, (len(P), 1)), M_, stufe(s_, -0.7, 0.1)), H, stufe(s_, 0.05, 0.8)); return c * (0.30 + 0.70 * q['ao'][:, None]), hf, None
    return fn
