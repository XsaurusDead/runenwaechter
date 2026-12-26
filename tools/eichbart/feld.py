# Volumenfelder (Abstand zur Oberfläche auf einem Gitter): Grundkörper weich vereinen, Stränge auf der Oberfläche verlegen, Netz daraus ziehen
import sys, os; sys.path.insert(0, os.environ.get('PYLIB', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../py')))
import numpy as np
from scipy import ndimage as ndi
from skimage import measure
A = lambda *v: np.array(v, np.float32)
def lang(v): return np.sqrt((v * v).sum(-1))
def norm(v): return v / np.maximum(lang(v)[..., None], 1e-9)
def weich(a, b, x): q = np.clip((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

# ---- Rauschen: Gradientenrauschen, für Gitter und einzelne Punkte
_rng = np.random.default_rng(7); _P = _rng.permutation(256).astype(np.int32); _P = np.concatenate([_P, _P, _P]); _G = norm(_rng.normal(size=(256, 3)).astype(np.float32))
def rausch(p):   # p (..., 3) -> etwa -1..1
    i = np.floor(p).astype(np.int32); f = (p - i).astype(np.float32); i &= 255; u = f * f * f * (f * (f * 6 - 15) + 10); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                g = _G[_P[_P[_P[i[..., 0] + a] + i[..., 1] + b] + i[..., 2] + c]]; d = g[..., 0] * (f[..., 0] - a) + g[..., 1] * (f[..., 1] - b) + g[..., 2] * (f[..., 2] - c)
                r = r + d * (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
    return r * 1.7
def fbm(p, o=4, l=2.03, g=0.5):
    r, a, s = 0.0, 1.0, 0.0
    for i in range(o): r = r + a * rausch(p + i * 17.3); s += a; a *= g; p = p * l
    return r / s
def zellen(p):   # Zellmuster: Abstand zum nächsten und übernächsten Punkt
    i = np.floor(p).astype(np.int32); f = p - i; d1 = np.full(p.shape[:-1], 9, np.float32); d2 = d1.copy(); wer = np.zeros(p.shape[:-1], np.int32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                h = _P[_P[_P[(i[..., 0] + a) & 255] + ((i[..., 1] + b) & 255)] + ((i[..., 2] + c) & 255)]; q = _G[h] * 0.42 + 0.5; d = np.sqrt((q[..., 0] + a - f[..., 0]) ** 2 + (q[..., 1] + b - f[..., 1]) ** 2 + (q[..., 2] + c - f[..., 2]) ** 2)
                n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); wer = np.where(n, h, wer); d1 = np.where(n, d, d1)
    return d1, d2, wer

class Feld:
    def __init__(s, lo, hi, h, fern=0.6):
        s.lo = np.array(lo, np.float32); s.h = h; s.n = np.ceil((np.array(hi) - s.lo) / h - 1e-3).astype(int) + 1; s.fern = fern; s.D = np.full(s.n, fern, np.float32)
    def achse(s, i, a, b): return (s.lo[i] + s.h * np.arange(a, b)).astype(np.float32)
    def stueck(s, lo, hi):
        a = np.clip(np.floor((np.asarray(lo) - s.lo) / s.h).astype(int), 0, s.n); b = np.clip(np.ceil((np.asarray(hi) - s.lo) / s.h).astype(int) + 1, 0, s.n)
        if (b <= a).any(): return None
        return tuple(slice(x, y) for x, y in zip(a, b)), s.achse(0, a[0], b[0])[:, None, None], s.achse(1, a[1], b[1])[None, :, None], s.achse(2, a[2], b[2])[None, None, :]
    def misch(s, st, d, k, art='plus'):
        if art == 'plus': s.D[st] = smin(s.D[st], d, k) if k else np.minimum(s.D[st], d)
        elif art == 'weg': s.D[st] = smax(s.D[st], -d, k) if k else np.maximum(s.D[st], -d)
    # Ellipsoid (r je Achse, dreh = 3x3)
    def ei(s, c, r, k=0.12, art='plus', dreh=None):
        c, r = np.array(c, np.float32), np.array(r, np.float32) * np.ones(3, np.float32); m = r.max() + k + 0.12; q = s.stueck(c - m, c + m)
        if q is None: return s
        st, X, Y, Z = q; x, y, z = X - c[0], Y - c[1], Z - c[2]
        if dreh is not None: x, y, z = [dreh[0, i] * x + dreh[1, i] * y + dreh[2, i] * z for i in range(3)]
        k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2); s.misch(st, k0 * (k0 - 1) / np.maximum(k1, 1e-6), k, art); return s
    # Kapsel mit zwei Radien; platt: Streckung quer (rx, rz) wird über ei gelöst
    def kapsel(s, a, b, r0, r1=None, k=0.1, art='plus'):
        a, b = np.array(a, np.float32), np.array(b, np.float32); r1 = r0 if r1 is None else r1; m = max(r0, r1) + k + 3 * s.h; q = s.stueck(np.minimum(a, b) - m, np.maximum(a, b) + m)
        if q is None: return s
        st, X, Y, Z = q; v = b - a; l = float(v @ v) + 1e-9; x, y, z = X - a[0], Y - a[1], Z - a[2]; t = np.clip((x * v[0] + y * v[1] + z * v[2]) / l, 0, 1); s.misch(st, np.sqrt((x - t * v[0]) ** 2 + (y - t * v[1]) ** 2 + (z - t * v[2]) ** 2) - (r0 + (r1 - r0) * t), k, art); return s
    # Schlauch entlang Punkten mit eigenem Radius je Punkt: erst alle Teilstücke hart vereinen, dann einmal weich ins Feld
    def schlauch(s, P, R, k=0.05, art='plus'):
        P = np.asarray(P, np.float32); R = np.broadcast_to(np.asarray(R, np.float32), (len(P),)); m = R.max() + k + 3 * s.h; q = s.stueck(P.min(0) - m, P.max(0) + m)
        if q is None: return s
        st, X, Y, Z = q; d = np.full([X.shape[0], Y.shape[1], Z.shape[2]], 9, np.float32); o = np.array([X[0, 0, 0], Y[0, 0, 0], Z[0, 0, 0]])
        for a, b, r0, r1 in zip(P, P[1:], R, R[1:]):
            mm = max(r0, r1) + k + 3 * s.h; i0 = np.clip(((np.minimum(a, b) - mm - o) / s.h).astype(int), 0, d.shape); i1 = np.clip(np.ceil((np.maximum(a, b) + mm - o) / s.h).astype(int) + 1, 0, d.shape); w = tuple(slice(x, y) for x, y in zip(i0, i1)); v = b - a; l = float(v @ v) + 1e-9
            x, y, z = X[w[0]] - a[0], Y[:, w[1]] - a[1], Z[:, :, w[2]] - a[2]; t = np.clip((x * v[0] + y * v[1] + z * v[2]) / l, 0, 1); d[w] = np.minimum(d[w], np.sqrt((x - t * v[0]) ** 2 + (y - t * v[1]) ** 2 + (z - t * v[2]) ** 2) - (r0 + (r1 - r0) * t))
        g = d < 8; D = s.D[st]; n = smin(D, d, k) if art == 'plus' else smax(D, -d, k); D[g] = n[g]; return s
    def kasten(s, c, r, rund=0.05, k=0.05, art='plus', dreh=None):
        c, r = np.array(c, np.float32), np.array(r, np.float32); m = lang(r) + k + 0.05; q = s.stueck(c - m, c + m)
        if q is None: return s
        st, X, Y, Z = q; x, y, z = X - c[0], Y - c[1], Z - c[2]
        if dreh is not None: x, y, z = [dreh[0, i] * x + dreh[1, i] * y + dreh[2, i] * z for i in range(3)]
        x, y, z = [abs(v) - r[i] + rund for i, v in enumerate((x, y, z))]; s.misch(st, np.sqrt(np.maximum(x, 0) ** 2 + np.maximum(y, 0) ** 2 + np.maximum(z, 0) ** 2) + np.minimum(np.maximum(np.maximum(x, y), z), 0) - rund, k, art); return s
    def wert(s, p, D=None): q = (np.asarray(p, np.float32) - s.lo) / s.h; return ndi.map_coordinates(s.D if D is None else D, q.reshape(-1, 3).T, order=1, mode='nearest').reshape(q.shape[:-1])
    def grad(s, p, D=None, e=None):
        e = e or s.h; p = np.asarray(p, np.float32); E = np.eye(3, dtype=np.float32) * e; return norm(np.stack([s.wert(p + E[i], D) - s.wert(p - E[i], D) for i in range(3)], -1))
    def auf(s, p, D=None, n=4):   # Punkte auf die Oberfläche ziehen
        for _ in range(n): p = p - s.grad(p, D) * np.clip(s.wert(p, D), -0.15, 0.15)[..., None]
        return p
    def netz(s, D=None, null=0.0): v, f, _, _ = measure.marching_cubes(s.D if D is None else D, null); return (v * s.h + s.lo).astype(np.float32), f.astype(np.int32)
    def punkte(s): return s.achse(0, 0, s.n[0])[:, None, None], s.achse(1, 0, s.n[1])[None, :, None], s.achse(2, 0, s.n[2])[None, None, :]

def drehung(x=0, y=0, z=0):
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])).astype(np.float32)
def spline(P, n):   # weiche Kurve durch die Punkte
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); f = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return (0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)).astype(np.float32)
# Viele Stränge zugleich über die Oberfläche von D führen: seeds (n,3), fluss(p, n) = Richtung; gibt (schritte, n, 3)
def spuren(F, D, seeds, fluss, schritte, ds):
    p = F.auf(seeds, D, 6); L = [p]; v = None
    for _ in range(schritte):
        n = F.grad(p, D, F.h * 2); f = fluss(p, n); f = norm(f - (f * n).sum(-1, keepdims=True) * n); v = f if v is None else norm(v * 0.55 + f * 0.45); p = F.auf(p + v * ds, D, 2); L.append(p)
    return np.stack(L)
def einfach(v, f, ziel, hart=0.0):   # Netz ausdünnen
    import fast_simplification as fs
    return fs.simplify(v, f, target_count=int(ziel), agg=5)
