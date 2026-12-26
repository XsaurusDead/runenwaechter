# Eichbart: Rüstung und Schmuck aus Flächen mit fester Form. Jedes Teil: Ecken, Dreiecke, Normalen, q (3 eigene Werte je Ecke für die Malerei), Stoff, Knochen
import numpy as np
from feld import *
from leib import J, sp
RINDE, BART, STEIN, GOLD, BLATT, JUWEL, HUT, STIEL, TUCH, SEIL, LICHT, AUGE, GEWEIH, HERZ, MOOS, LID = range(16)
FEIN = [1]
def sg(a, b): return a if FEIN[0] else b   # Unterteilung PC / Brille
class Teil:
    def __init__(s, name, v, f, stoff, knochen, q=None, n=None, spiegel=False, gleich=None, dicht=1.0, glatt=50):
        s.name, s.v, s.f, s.stoff, s.knochen, s.spiegel, s.gleich, s.dicht = name, np.asarray(v, np.float32), np.asarray(f, np.int32), stoff, knochen, spiegel, gleich, dicht
        s.q = np.zeros((len(s.v), 3), np.float32) if q is None else np.asarray(q, np.float32)
        if n is None and glatt is not None: s.knicke(glatt)
        elif n is None: s.n = None
        else: s.n = np.asarray(n, np.float32)
    def knicke(s, grad):   # Kanten über „grad“ hart, sonst weich; Ecken werden dort getrennt
        v, f = s.v, s.f; a = v[f]; fn = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); gut = lang(fn) > 1e-10; f, fn = f[gut], fn[gut]; un = norm(fn); w = np.cos(np.radians(grad)); key = np.unique(np.round(v, 5), axis=0, return_inverse=True)[1].reshape(-1); je = {}
        for i, t in enumerate(f):
            for c in range(3): je.setdefault(int(key[t[c]]), []).append((i, c))
        nv, nq, nn, nf = [], [], [], np.zeros_like(f); neu = {}
        for k, L in je.items():
            I = np.array([i for i, _ in L]); U = un[I]; W = fn[I]; D = U @ U.T > w
            for r, (i, c) in enumerate(L):
                m = (W * D[r][:, None]).sum(0); m = m / (np.linalg.norm(m) + 1e-12); e = f[i, c]; sch = (int(e), *np.round(m, 3))
                if sch not in neu: neu[sch] = len(nv); nv.append(v[e]); nq.append(s.q[e]); nn.append(m)
                nf[i, c] = neu[sch]
        s.v, s.q, s.n, s.f = np.array(nv, np.float32), np.array(nq, np.float32), np.array(nn, np.float32), nf
def zusammen(L):   # mehrere (v, f, q)
    V, Fa, Q, o = [], [], [], 0
    for v, f, q in L: V.append(v); Fa.append(np.asarray(f) + o); Q.append(q); o += len(v)
    return np.vstack(V), np.vstack(Fa), np.vstack(Q)
def gitter(P, zu_u=False, zu_v=False):   # P (nu, nv, 3) -> Dreiecke
    nu, nv = P.shape[:2]; I = np.arange(nu * nv).reshape(nu, nv); a = I if zu_u else I[:-1]; b = np.roll(I, -1, 0) if zu_u else I[1:]
    a2, b2 = (np.roll(a, -1, 1), np.roll(b, -1, 1)) if zu_v else (a[:, 1:], b[:, 1:]); a1, b1 = (a, b) if zu_v else (a[:, :-1], b[:, :-1]); return P.reshape(-1, 3), np.vstack([np.stack([a1, b1, b2], -1).reshape(-1, 3), np.stack([a1, b2, a2], -1).reshape(-1, 3)])
def rohr(P, R, seg=8, zu=False, deckel=True, platt=1.0, q3=100.0, auf=None):
    P = np.asarray(P, np.float32); R = np.broadcast_to(np.asarray(R, np.float32), (len(P),))
    if not FEIN[0]: seg = min(seg, 4); w = max(2 if len(P) > 12 else 1, len(P) // 20); i = np.arange(0, len(P), w) if zu else np.unique(np.r_[np.arange(0, len(P), w), len(P) - 1]); P, R = P[i], R[i]
    n = len(P); T = norm(np.gradient(P, axis=0)) if not zu else norm(np.roll(P, -1, 0) - np.roll(P, 1, 0)); u = np.zeros_like(P); h = A(0, 1, 0) if auf is None else np.asarray(auf, np.float32); h = h if abs(T[0] @ h) < 0.9 else A(1, 0, 0); u[0] = norm(h - T[0] * (h @ T[0]))
    for i in range(1, n): w = u[i - 1] - T[i] * (u[i - 1] @ T[i]); u[i] = norm(w)
    w = np.cross(T, u); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); V = P[:, None] + (np.cos(a)[None, :, None] * u[:, None] * platt + np.sin(a)[None, :, None] * w[:, None]) * R[:, None, None]; v, f = gitter(V, zu, True); f = f[:, ::-1]; q = np.stack([np.repeat(np.linspace(0, 1, n), seg), np.tile(a, n), np.full(n * seg, q3)], -1)
    if deckel and not zu:
        for e, inn in ((0, False), (n - 1, True)):
            c = len(v); v = np.vstack([v, P[e][None]]); q = np.vstack([q, [[e / (n - 1), 0, q3]]]); r = e * seg + np.arange(seg); r2 = np.roll(r, -1); f = np.vstack([f, np.stack([np.full(seg, c), r, r2] if inn else [np.full(seg, c), r2, r], -1)])
    return v, f, q
def kugel(c, r, u=8, w=5, q=(0, 0, 200)): u, w = (u, w) if FEIN[0] else (max(4, u * 2 // 3), max(2, w * 2 // 3)); a = np.linspace(0, 2 * np.pi, u, endpoint=False); b = np.linspace(0.0001, np.pi - 0.0001, w + 1); V = np.stack([np.sin(b)[:, None] * np.cos(a)[None], np.cos(b)[:, None] * np.ones(u)[None], np.sin(b)[:, None] * np.sin(a)[None]], -1).astype(np.float32); v, f = gitter(V, False, True); return v * np.asarray(r, np.float32) + np.asarray(c, np.float32), f[:, ::-1], np.tile(np.float32(q), (len(v), 1))
def rahmen(z, y=(0, 1, 0)): z = norm(np.asarray(z, np.float32)); x = norm(np.cross(np.asarray(y, np.float32), z)); return np.stack([x, np.cross(z, x), z], 1)   # Spalten x, y, z
def tiefe(F, c, d, von=1.6, bis=0.2):   # äußerster Treffer auf Strahlen c + d·t
    t = np.arange(von, bis, -0.02, np.float32); p = np.asarray(c)[..., None, :] + d[..., None, :] * t[:, None]; w = F.wert(p) < 0; i = np.argmax(w, -1); return np.where(w.any(-1), t[i], bis)
def raute(c, z, h, b, t=0.12, gold=0.05, y=(0, 1, 0)):   # geschliffener Stein in goldener Fassung: (Juwel, Fassung)
    M = rahmen(z, y); w = lambda P: np.asarray(P, np.float32) @ M.T + np.asarray(c, np.float32); K = np.array([(0, h), (b, 0), (0, -h), (-b, 0)], float)
    a = [(x, yy, 0.02) for x, yy in K]; i = [(x * 0.52, yy * 0.52, t) for x, yy in K]; V = a + i; f = []; [f.extend([(k, 4 + k, 4 + (k + 1) % 4), (k, 4 + (k + 1) % 4, (k + 1) % 4)]) for k in range(4)]; f += [(4, 6, 5), (4, 7, 6)]; q = [(k % 4, 0, 0) for k in range(4)] + [(k % 4, 1, 0) for k in range(4)]
    L = []; e = 1 + gold / min(h, b) * 1.15; pr = [(1.0, -0.06), (1.0, 0.05), (1 + (e - 1) * 0.5, 0.085), (e, 0.04), (e, -0.06)]; R = np.array([[(x * m, yy * m, z0) for m, z0 in pr] for x, yy in K], np.float32); v, g = gitter(R, True, False); L.append((w(v), g, np.tile(np.float32((0, 0, 300)), (len(v), 1))))
    for x, yy in K: L.append(kugel(w([(x * e, yy * e, 0.03)])[0], gold * 0.85, 6, 4))
    return (w(V), np.array(f), np.array(q, float)), zusammen(L)
# Eichenblatt: Länge 1 entlang +y, gebuchtet, längs geknickt und gebogen. fein: Buchten als Umriss
def blattform(fein=True):
    fein = fein and FEIN[0]
    U = [(0.0, 0.03), (0.1, 0.05), (0.2, 0.2), (0.3, 0.13), (0.42, 0.3), (0.53, 0.19), (0.66, 0.31), (0.76, 0.18), (0.88, 0.2), (1.0, 0.0)] if fein else [(0.0, 0.04), (0.35, 0.27), (0.7, 0.24), (1.0, 0.0)]
    V, q = [], []
    for y, x in U: b = -0.22 * y * y; V += [(-x, y, b + x * 0.22), (0, y, b), (x, y, b + x * 0.22)]; q += [(y, -x, 0), (y, 0, 0), (y, x, 0)]
    f = []
    for i in range(len(U) - 1):
        a = i * 3; b = a + 3; o = i == len(U) - 2
        f += [(a, a + 1, b + 1), (a + 1, a + 2, b + 1)] + ([] if o else [(a, b + 1, b), (a + 2, b + 2, b + 1)])
    return np.array(V, np.float32), np.array(f), np.array(q, np.float32)
def blatt(p, richtung, normal, l, b=1.0, fein=True, roll=0.0):
    v, f, q = blattform(fein); y = norm(np.asarray(richtung, np.float32)); n = np.asarray(normal, np.float32); n = norm(n - y * (n @ y)); x = np.cross(y, n); c, s = np.cos(roll), np.sin(roll); x, n = x * c + n * s, n * c - x * s; M = np.stack([x * b, y, n], 1) * l; w = v @ M.T + np.asarray(p, np.float32); no = np.tile(n, (len(v), 1)) + np.outer(-v[:, 0] * 1.2, x); m = len(v)
    return np.vstack([w, w - n * 0.004]), np.vstack([f, f[:, ::-1] + m]), np.vstack([q, q]), norm(np.vstack([no, -no]))

def pilz(p, d, s):   # Pilz an p, wächst in Richtung d: (Hut, Stiel)
    d = norm(d); x = norm(np.cross(d, A(0.3, 0.1, 1))); M = np.stack([x, d, np.cross(x, d)], 1); na = sg(11, 7); a = np.linspace(0, 2 * np.pi, na, endpoint=False); U = sg([(0.001, 1.0), (0.2, 0.97), (0.38, 0.85), (0.5, 0.64), (0.52, 0.52), (0.42, 0.52), (0.12, 0.6)], [(0.001, 1.0), (0.32, 0.9), (0.52, 0.55), (0.12, 0.6)])
    v, f = gitter(np.stack([np.stack([np.cos(a) * r, 0 * a + y, np.sin(a) * r], -1) for r, y in U]).astype(np.float32), False, True); q = np.stack([np.repeat(sg(np.linspace(0, 1, 7), np.array([0, 0.33, 0.67, 1.0])), na), np.tile(a, len(U)), 0 * v[:, 0]], -1); w, g, q2 = rohr([(0, -0.1, 0), (0.02, 0.3, 0), (0, 0.62, 0)], [0.16, 0.11, 0.1], 7, deckel=False)
    return (v @ M.T * s + p, f[:, ::-1], q), (w @ M.T * s + p, g, q2)

def baue(F, K, HF, HG, Ge, rng=None):
    """F Leib, K Schädel, HF/HG Hand (Feld, Fingerbahnen), Ge Geweih/Kranz (Bahnen). Gibt Teile; spiegel=True: gilt für beide Seiten (gebaut für x > 0)"""
    R = rng or np.random.default_rng(12); T = []; B1 = []; blaetter = lambda name, L, knochen, spiegel=False: B1.append((name, L, knochen, spiegel)); r = lambda a, b: float(R.uniform(a, b))
    # ---- Augen, Lider
    c = A(0.36, 5.3, 1.565); na, nb = sg((11, 9), (6, 5)); a = np.linspace(-1.25, 1.25, na); b = np.linspace(-1.1, 1.1, nb); d = np.stack([np.sin(a)[:, None] * np.cos(b)[None], np.sin(b)[None] * np.ones(na)[:, None], np.cos(a)[:, None] * np.cos(b)[None]], -1); v, f = gitter(d.astype(np.float32)); T.append(Teil('Auge', v * 0.205 + c, f, AUGE, 'Head', np.stack([v[:, 0], v[:, 1], v[:, 2]], -1), v, True, dicht=2.2))
    na, nb = sg((10, 5), (6, 3)); a = np.linspace(-1.5, 1.5, na); b = np.linspace(-0.02, 1.35, nb); M = drehung(-0.62, 0, -0.2); d = np.stack([np.sin(a)[:, None] * np.cos(b)[None], np.sin(b)[None] * np.ones(na)[:, None], np.cos(a)[:, None] * np.cos(b)[None]], -1).astype(np.float32); d[:, 0] *= 1.05; v, f = gitter(d); T.append(Teil('Lid', v @ M.T * 0.222 + c, f, LID, 'Lid', None, norm(v @ M.T), True))
    # ---- Schulterplatten: drei Lagen Stein über der Schulter, Goldrand, Nieten, Rune (Malerei), Moospolster, Pilze
    c = A(1.93, 4.86, -0.05); ax = norm(A(0.42, 1, 0.05)); e1 = norm(np.cross(A(0, 0, 1), ax)) * -1; e1 = e1 if e1[0] > 0 else -e1; e2 = norm(np.cross(ax, e1)); e2 = e2 if e2[2] > 0 else -e2
    def kug(th, ph, rad): return c + rad[..., None] * (np.cos(ph)[..., None] * ax + np.sin(ph)[..., None] * (np.cos(th)[..., None] * e1 + np.sin(th)[..., None] * e2 * 1.06))
    lagen = [(0.0, 0.98, 1.17, 6), (0.84, 1.42, 1.13, 7), (1.27, 1.84, 1.06, 8)]; gold = []; nieten = []; steine = []
    for j, (p0, p1, rad, nst) in enumerate(lagen):
        kante = []; dt = 2 * np.pi / nst
        for i in range(nst):
            t0 = (i + 0.5 * (j % 2)) * dt; ho = r(-0.025, 0.03); kipp = r(-0.03, 0.03); lang_ = p1 + r(-0.035, 0.05)
            U = [0.0, 0.05, 0.5, 0.95, 1.0] if FEIN[0] else [0.0, 0.5, 1.0]; W = [0.0, 0.08, 0.5, 0.9, 1.0] if FEIN[0] else [0.0, 0.6, 1.0]; g = 0.03
            uu, ww = np.meshgrid(U, W, indexing='ij'); unten = lang_ - 0.1 * np.abs(uu * 2 - 1) ** 1.6; ph = p0 + 0.02 + (unten - p0) * ww; th = t0 + dt * (g + (1 - 2 * g) * uu); rand = np.minimum(np.minimum(uu, 1 - uu) / 0.05, np.minimum(ww, 1 - ww) / 0.09).clip(0, 1); aussen = rad + ho + 0.085 * ww ** 2 + kipp * (uu - 0.5) + 0.045 * rand - 0.02 * np.abs(uu * 2 - 1) ** 2
            G_ = kug(th, ph, aussen); m, h = len(U), len(W); rr = [(a, 0) for a in range(m)] + [(m - 1, b) for b in range(1, h)] + [(a, h - 1) for a in range(m - 2, -1, -1)] + [(0, b) for b in range(h - 2, 0, -1)]; ring = np.array([G_[a, b] for a, b in rr]); innen = np.array([kug(np.array(th[a, b]), np.array(ph[a, b]), np.array(aussen[a, b] - 0.17)) for a, b in rr]); v, f = gitter(G_); q = np.stack([uu.ravel(), ww.ravel(), np.full(m * h, j * 10 + i + 0.0)], -1); o = len(v); k = len(ring); I = np.arange(k); I2 = np.roll(I, -1)
            steine.append((np.vstack([v, ring, innen]), np.vstack([f, np.stack([o + I, o + k + I, o + k + I2], -1), np.stack([o + I, o + k + I2, o + I2], -1)]), np.vstack([q, np.array([(uu[a, b], ww[a, b], j * 10 + i) for a, b in rr]), np.array([(uu[a, b], ww[a, b], j * 10 + i) for a, b in rr])])))
            kante += [G_[a, h - 1] - (G_[a, h - 1] - c) * 0.012 for a in (0, m // 2, m - 1)]; nieten += [kugel(kug(np.array(th[a, 0]), np.array(ph[a, h - 1] - 0.13), np.array(aussen[a, h // 2] + 0.05)), 0.055, 5, 2) for a in ([1, m - 2] if FEIN[0] else [1])]
        gold.append(rohr(np.array(kante), 0.052 if j == 0 else 0.046, 6, True, auf=ax))
    if FEIN[0] == 0: nieten = nieten[::2]
    T.append(Teil('Schulterstein', *[zusammen(steine)[i] for i in (0, 1)], STEIN, 'Platte', zusammen(steine)[2], spiegel=True, dicht=0.95)); g = zusammen(gold + nieten); T.append(Teil('Schultergold', g[0], g[1], GOLD, 'Platte', g[2], spiegel=True, dicht=0.7))
    n, m = sg(26, 12), sg(9, 5); th = np.linspace(0, 2 * np.pi, n, endpoint=False); ph = np.linspace(0.001, 1, m); TH, PH = np.meshgrid(th, ph, indexing='ij'); rand = 0.72 + 0.12 * np.sin(TH * 3 + 1) + 0.09 * np.sin(TH * 7) + 0.05 * np.sin(TH * 13); d = kug(TH, PH * rand, 1 + 0 * TH) - c; hoch = 1.185 + 0.17 * (1 - PH ** 3.5) + 0.05 * fbm(d * 4.0, 3) * (1 - PH ** 4); v, f = gitter((c + d * hoch[..., None]).astype(np.float32), True, False); T.append(Teil('Schultermoos', v, f, MOOS, 'Platte', np.stack([TH.ravel(), PH.ravel(), 0 * TH.ravel()], -1), spiegel=True, dicht=0.9, glatt=180))
    L = []; [L.append(blatt(kug(np.array(t), np.array(0.6 + 0.1 * np.sin(t * 3 + 1) + r(-0.05, 0.08)), np.array(1.24)), kug(np.array(t), np.array(1.25), np.array(1.25)) - kug(np.array(t), np.array(0.65), np.array(1.18)) + A(r(-0.1, 0.1), 0, r(-0.1, 0.1)), kug(np.array(t), np.array(0.8), np.array(1)) - c, r(0.34, 0.5), 1.0, True, r(-0.3, 0.3))) for t in np.linspace(0, 2 * np.pi, sg(15, 8), endpoint=False)]; blaetter('Schulterlaub', L, 'Platte', True)
    H, St = [], []
    for t, p, s in ((1.2, 0.18, 0.52), (2.0, 0.42, 0.36), (0.5, 0.45, 0.3), (4.4, 0.35, 0.42), (5.2, 0.5, 0.26)): q = kug(np.array(t), np.array(p), np.array(1.29)); a, b = pilz(q, norm(q - c) * 0.6 + A(0, 0.7, 0.1), s); H.append(a); St.append(b)
    pz = [('Platte', True, H, St)]; H, St = [], []
    for p, d, s in (((-0.62, 5.3, -1.05), (-0.3, 0.8, -0.5), 0.5), ((-0.95, 5.12, -1.15), (-0.5, 0.6, -0.6), 0.34), ((0.35, 5.45, -0.95), (0.1, 0.9, -0.4), 0.4), ((0.1, 5.1, -1.35), (0, 0.6, -0.8), 0.3)): q = F.auf(A(*p)[None], None, 8)[0]; a, b = pilz(q, norm(A(*d)), s); H.append(a); St.append(b)
    pz.append(('Chest', False, H, St))
    for k, sp_, H, St in pz: h = zusammen(H); T.append(Teil('Pilzhut' + k, h[0], h[1], HUT, k, h[2], spiegel=sp_, dicht=1.1)); h = zusammen(St); T.append(Teil('Pilzstiel' + k, h[0], h[1], STIEL, k, h[2], spiegel=sp_, dicht=0.6))
    # ---- Armschienen: Steinring am Unterarm, dem Umfang angepasst
    e, m = J['Elbow'], J['Hand']; ax = norm(m - e); M = rahmen(ax, (0, 0, 1)); n = sg(24, 12); th = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.cos(th)[:, None] * M[:, 0] + np.sin(th)[:, None] * M[:, 1]; L0 = np.linalg.norm(m - e); steine, gold = [], []
    ringe = [(0.5, 0.74, 0.0), (0.72, 1.0, 0.045)]
    def huelle(t, extra): rr = tiefe(F, e + ax * t * L0 + 0 * D, D, 1.3, 0.3); rr = np.maximum(rr, 0.6); rr = np.minimum(ndi.gaussian_filter1d(rr, 1.6, mode='wrap'), 1.02) + 0.03; return e + ax * t * L0 + D * (rr + extra)[:, None]
    for j, (t0, t1, ex) in enumerate(ringe):
        tt = [t0 + 0.06, t0, t0, t0 + 0.02, (t0 + t1) / 2, t1 - 0.02, t1, t1, t1 - 0.06]; dr = [-0.05, 0.0, 0.07, 0.11, 0.135, 0.115, 0.075, 0.0, -0.05]; P = np.stack([huelle(t, x + ex) for t, x in zip(tt, dr)], 1); v, f = gitter(P, True, False); steine.append((v, f, np.stack([np.repeat(th, 9), np.tile(np.linspace(0, 1, 9), n), np.full(n * 9, 3.0 + j)], -1)))
        for t in (t0, t1): gold.append(rohr(huelle(t, ex + 0.075), 0.052, 6, True))
    for t in np.linspace(0, 2 * np.pi, sg(8, 4), endpoint=False): i = int(t / (2 * np.pi) * n); gold.append(kugel(huelle(0.61, 0.15)[i], 0.055, 6, 3)); 
    g = zusammen(steine); T.append(Teil('Armstein', g[0], g[1], STEIN, 'Elbow', g[2], spiegel=True, dicht=1.0)); 
    i = int(np.argmax(D @ norm(A(1, 0, 0.75)))); p = huelle(0.86, 0.2)[i]; ju, fa = raute(p, D[i], 0.34, 0.22, 0.13, 0.06, -ax); juwel = [('Elbow', True, [ju])]; gold.append(fa); g = zusammen(gold); T.append(Teil('Armgold', g[0], g[1], GOLD, 'Elbow', g[2], spiegel=True, dicht=0.7))
    # ---- Knöchelsteine
    from kopf import On, Dn, Vn, FING
    S1, G1 = [], []
    for i, (v0, l) in enumerate(FING):
        p = HG[i][6] + On * 0.2 + Dn * 0.02; M = np.stack([Dn, Vn, On], 1); w, h, t = 0.2 * l, 0.142, 0.13; a = [(x * w, y * h, 0.0) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b = [(x * w * 0.98, y * h * 0.98, t * 0.6) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; cc = [(x * w * 0.62, y * h * 0.62, t * 1.35) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; V = np.array(a + b + cc, np.float32) @ M.T + p; f = []
        for o in (0, 4): f += [t2 for k in range(4) for t2 in ((o + k, o + (k + 1) % 4, o + 4 + (k + 1) % 4), (o + k, o + 4 + (k + 1) % 4, o + 4 + k))]
        f += [(8, 9, 10), (8, 10, 11)]; f = np.array(f); f = f if np.linalg.det(M) > 0 else f[:, ::-1]; S1.append((V, f, np.tile(np.float32((i, 0.5, 6)), (12, 1)))); g = np.array([(x * w * 1.05, y * h * 1.08, 0.02) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], np.float32) @ M.T + p; G1.append(rohr(g, 0.036, 5, True))
    g = zusammen(S1); T.append(Teil('Knoechel', g[0], g[1], STEIN, 'Finger', g[2], spiegel=True, dicht=1.2, glatt=25)); g = zusammen(G1); T.append(Teil('Knoechelgold', g[0], g[1], GOLD, 'Finger', g[2], spiegel=True, dicht=0.6))
    # ---- Krone: Goldreif um den Schädel, Zacken aus Eichenlaub, großer Stein auf der Stirn
    c = A(0, 6.02, 0.92); N = norm(A(0, 1, 0.3)); u, w = A(1, 0, 0), norm(np.cross(A(1, 0, 0), N)); w = w if w[2] > 0 else -w; n = sg(32, 18); th = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.sin(th)[:, None] * u + np.cos(th)[:, None] * w; rr = tiefe(K, c + 0 * D, D, 1.05, 0.35); rr = np.minimum(ndi.gaussian_filter1d(ndi.maximum_filter1d(rr, 3, mode='wrap'), 1.5, mode='wrap'), 0.86) + 0.02
    P = np.stack([c + D * (rr + x)[:, None] + N * y for x, y in ((-0.05, -0.1), (0.045, -0.115), (0.07, -0.06), (0.055, 0.0), (0.07, 0.07), (0.045, 0.125), (-0.05, 0.11))], 1); v, f = gitter(P, True, False); reif = [(v, f, np.stack([np.repeat(th, 7), np.tile(np.linspace(0, 1, 7), n), np.full(n * 7, 2.0)], -1))]
    kr = []
    for i, t in enumerate(np.linspace(0, 2 * np.pi, 11, endpoint=False)):
        k = int(round(t / (2 * np.pi) * n)) % n
        if min(t, 2 * np.pi - t) < 0.2: continue
        kr.append(blatt(c + D[k] * (rr[k] + 0.05) + N * 0.05, N + D[k] * 0.22, D[k], 0.42 + 0.1 * (i % 2), 1.0, True))
    ju, fa = raute(c + D[0] * (rr[0] + 0.09) + N * 0.12, D[0] + N * 0.12, 0.3, 0.19, 0.12, 0.055, N); juwel.append(('Head', False, [ju])); reif.append(fa); g = zusammen(reif); T.append(Teil('Krone', g[0], g[1], GOLD, 'Head', g[2], dicht=1.2)); B1.append(('Goldlaub', kr, 'Head', False))
    # ---- Geweih: Goldringe, Laub an den Enden, Laterne
    gold = []; H = Ge['haupt']; tang = norm(np.gradient(H, axis=0))
    for i, rad in ((5, 0.225), (7, 0.21), (24, 0.16)): x = rahmen(tang[i]); a = np.linspace(0, 2 * np.pi, 14, endpoint=False); gold.append(rohr(H[i] + (np.cos(a)[:, None] * x[:, 0] + np.sin(a)[:, None] * x[:, 1]) * rad, 0.045, 6, True))
    L = []
    for P in Ge['alle']:
        t = norm(P[-1] - P[-3]); 
        for k in range(sg(4, 3)): d = norm(t * 0.9 + A(*R.normal(size=3)) * 0.65); L.append(blatt(P[-1 - k] , d, A(*R.normal(size=3)) + A(0, 0.4, 0.8), r(0.3, 0.46), 1.0, k < 2, r(-0.4, 0.4)))
        for k in sg((len(P) // 2, len(P) * 2 // 3), ()): d = norm(A(*R.normal(size=3)) + A(0, 0.3, 0)); L.append(blatt(P[k] + d * 0.05, d, A(*R.normal(size=3)) + A(0, 0.5, 0.5), r(0.22, 0.34), 1.0, False, 0))
    blaetter('Geweihlaub', L, 'Geweih', True); p = H[21] + A(0, -0.1, 0); Lp = p; gl, li = [], []; gold.append(rohr([p + A(0, 0.02, 0), p + A(0, -0.2, 0)], 0.018, 4)); g = zusammen(gold); T.append(Teil('Geweihgold', g[0], g[1], GOLD, 'Geweih', g[2], spiegel=True, dicht=0.7))
    o = p + A(0, -0.22, 0); nl = sg(6, 4); a = np.linspace(0, 2 * np.pi, nl, endpoint=False) + 0.26; ring = lambda y, x: np.stack([np.cos(a) * x, 0 * a + y, np.sin(a) * x], -1).astype(np.float32) + o; gv = []
    for U in ([(0.02, 0.0), (0.1, -0.05), (0.17, -0.12), (0.18, -0.15), (0.12, -0.15)], [(0.12, -0.44), (0.17, -0.44), (0.17, -0.48), (0.08, -0.53), (0.01, -0.58)]): v, f = gitter(np.stack([ring(y, x) for x, y in U]), False, True); gv.append((v, f[:, ::-1], np.zeros((len(v), 3))))
    for k in range(sg(6, 0)): gv.append(rohr([ring(-0.14, 0.15)[k], ring(-0.45, 0.145)[k]], 0.016, 4, deckel=False))
    v, f = gitter(np.stack([ring(y, x) for x, y in ((0.1, -0.15), (0.125, -0.22), (0.125, -0.38), (0.1, -0.445))]), False, True); g = zusammen(gv); T.append(Teil('Laterne', g[0], g[1], GOLD, 'Laterne', g[2], spiegel=True, dicht=0.7)); T.append(Teil('Laternenlicht', v, f[:, ::-1], LICHT, 'Laterne', np.stack([0 * v[:, 0], (v[:, 1] - o[1]) / -0.45, 0 * v[:, 0]], -1), spiegel=True, dicht=0.5))
    # ---- Kranz hinter dem Kopf: Laub, Goldschellen
    Kc = Ge['kranz_mitte']; L, gold = [], []; n = Ge['kranz_r']; Kn = norm(A(0, 0.12, 1)); Ku = A(1, 0, 0); Kv = np.cross(Kn, Ku)
    nb = sg(40, 22)
    for i in range(nb): a = i / nb * 2 * np.pi + r(-0.04, 0.04); d = np.cos(a) * Ku + np.sin(a) * Kv; aus = 1 if i % 3 else -0.5; q = norm(d * aus + (np.sin(a) * Ku * -1 + np.cos(a) * Kv) * 0.55); L.append(blatt(Kc + d * (n + (0.1 if aus > 0 else -0.08)) + Kn * r(-0.08, 0.1), q, Kn + A(r(-0.3, 0.3), r(-0.1, 0.4), 0), r(0.36, 0.52) * (1 if aus > 0 else 0.7), 1.0, True, r(-0.35, 0.35)))
    blaetter('Kranzlaub', L, 'Kranz')
    for i in range(sg(8, 6)): a = (i + 0.5) / sg(8, 6) * 2 * np.pi; d = np.cos(a) * Ku + np.sin(a) * Kv; x = np.linspace(0, 2 * np.pi, sg(10, 5), endpoint=False); gold.append(rohr(Kc + d * n + (np.cos(x)[:, None] * d + np.sin(x)[:, None] * Kn) * 0.2, 0.05, 6, True)); gold.append(kugel(Kc + d * (n + 0.27), 0.075, 7, 4))
    ju, fa = raute(Kc + Kv * (n + 0.2) + Kn * 0.12, Kn, 0.34, 0.21, 0.12, 0.06); juwel.append(('Kranz', False, [ju])); gold.append(fa); g = zusammen(gold); T.append(Teil('Kranzgold', g[0], g[1], GOLD, 'Kranz', g[2], dicht=0.6))
    # ---- Gürtel: gedrehtes Seil, Schnalle, Laubkragen, Banner vorn und hinten
    n = 48; th = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.stack([np.sin(th), 0 * th, np.cos(th)], -1).astype(np.float32); gc = A(0, 2.6, -0.05); gr = ndi.gaussian_filter1d(tiefe(F, gc + 0 * D, D, 1.7, 0.5), 1.5, mode='wrap') + 0.05; se = []
    for k in range(2): w = th * 11 + k * np.pi; se.append(rohr(gc + D * (gr + 0.055 * np.cos(w))[:, None] + A(0, 1, 0) * (0.055 * np.sin(w))[:, None], 0.082, 6, True, q3=k))
    g = zusammen(se); T.append(Teil('Guertel', g[0], g[1], SEIL, 'Hip', g[2], dicht=0.8)); L = []
    nb = sg(24, 14)
    for i in range(nb): t = i / nb * 2 * np.pi; k = int(t / (2 * np.pi) * n); L.append(blatt(gc + D[k] * (gr[k] + 0.07 + 0.03 * (i % 2)) + A(0, -0.02, 0), A(0, -1, 0) + D[k] * r(0.16, 0.3), D[k] + A(0, 0.1, 0), r(0.52, 0.66), sg(1.25, 1.6), True, r(-0.15, 0.15)))
    blaetter('Guertellaub', L, 'Hip'); z0 = gc + D[0] * (gr[0] + 0.1); ns = sg(20, 12); a = np.linspace(0, 2 * np.pi, ns, endpoint=False); sch = []; pr = [(0.0, 0.1), (0.24, 0.1), (0.27, 0.13), (0.33, 0.14), (0.38, 0.1), (0.39, 0.02), (0.36, -0.05)]; P = np.stack([z0 + np.stack([np.cos(a) * x, np.sin(a) * x, 0 * a + y], -1) for x, y in pr]).astype(np.float32); v, f = gitter(P, False, True); sch.append((v, f[:, ::-1] if np.cross(P[2, 1] - P[2, 0], P[3, 0] - P[2, 0])[2] > 0 else f, np.stack([np.repeat([x for x, _ in pr], ns), np.tile(a, 7), np.full(7 * ns, 5.0)], -1)))
    for k in range(sg(8, 0)): sch.append(kugel(z0 + A(np.cos(k * np.pi / 4) * 0.33, np.sin(k * np.pi / 4) * 0.33, 0.15), 0.035, 6, 3))
    ju, fa = raute(z0 + A(0, 0, 0.13), (0, 0, 1), 0.2, 0.13, 0.09, 0.04); juwel.append(('Hip', False, [ju])); sch.append(fa); g = zusammen(sch); T.append(Teil('Schnalle', g[0], g[1], GOLD, 'Hip', g[2], dicht=1.4))
    for nr, (s, br, l) in enumerate(((1, 0.62, 1.5), (-1, 0.7, 1.45))):
        k0 = 0 if s > 0 else n // 2; m, h = sg((9, 11), (5, 6)); X = np.linspace(-1, 1, m); Y = np.linspace(0, 1, h); xx, yy = np.meshgrid(X, Y, indexing='ij'); un = 1 - 0.2 * abs(xx) ** 1.3 + 0.07 * np.cos(xx * 9); w = br * (0.86 + 0.2 * yy); P = np.stack([xx * w * s, gc[1] - 0.05 - yy * l * un, 0 * xx], -1); tief = ndi.gaussian_filter(np.maximum(tiefe(F, np.stack([P[..., 0], P[..., 1], 0 * xx], -1).astype(np.float32), np.broadcast_to(A(0, 0, s), P.shape), 1.7, 0.45), 0.9 - 0.25 * yy), 1.2); P[..., 2] = s * (np.maximum(tief, gr[k0] - 0.12) + 0.12 + 0.05 * np.sin(xx * 6 + 0.6) * yy); P = P.astype(np.float32); v, f = gitter(P); q = np.stack([xx.ravel(), yy.ravel(), 0 * xx.ravel() + nr], -1); nn = A(0, 0, s) * 0.035; f1 = f if np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0])[2] * s > 0 else f[:, ::-1]; V, Fa, Q = [v, v - nn], [f1, f1[:, ::-1] + len(v)], [q, q + A(0, 0, 10)]
        T.append(Teil('Banner%d' % nr, np.vstack(V), np.vstack(Fa), TUCH, 'Schurz%d' % nr, np.vstack(Q), dicht=1.0, glatt=70)); kante = np.vstack([P[0, :], P[1:, -1], P[-1, -2::-1]]); T.append(Teil('Bannergold%d' % nr, *(lambda g: (g[0], g[1], GOLD, 'Schurz%d' % nr, g[2]))(rohr(kante, 0.036, 5, auf=(0, 0, 1))), dicht=0.5))
    # ---- Herz
    v, f, q = kugel((0, 3.34, 1.0), (0.34, 0.34, 0.26), 14, 9); T.append(Teil('Herz', v, f, HERZ, 'Heart', q, glatt=180, dicht=1.2))
    # ---- Efeu auf dem Körper: Ranken mit Blättern
    ra = []
    for K_, k, _z in (([(1.2, 0.9, 0.85), (1.95, 1.3, 0.3), (1.5, 1.8, -0.5), (0.7, 2.1, 0.1)], 'Knee', 0), ([(-1.1, 4.4, 1.0), (-1.45, 3.9, 0.7), (-1.3, 3.3, 0.8), (-0.95, 2.95, 1.0)], 'Chest', 0), ([(1.0, 4.75, 0.9), (0.95, 4.2, 1.2), (1.2, 3.7, 0.95), (0.9, 3.15, 1.0)], 'Chest', 0), ([(-1.2, 5.3, -0.7), (-0.5, 5.5, -0.6), (0.4, 5.45, -0.8), (1.0, 5.1, -1.0), (0.8, 4.3, -1.3)], 'Chest', 0)):
        P = F.auf(spline(K_, 26), None, 8); N_ = F.grad(P, None, 0.05); P = P + N_ * 0.02; ra.append((k, rohr(P, 0.036, 5, deckel=False, q3=3))); L = []
        for i in range(1, 26, sg(2, 4)): t = norm(P[min(i + 1, 25)] - P[i - 1]); d = norm(np.cross(N_[i], t) * (1 if i // 2 % 2 else -1) + t * 0.5 + A(0, -0.25, 0) + N_[i] * 0.3); L.append(blatt(P[i] + N_[i] * 0.02, d, N_[i], r(0.2, 0.33) * sg(1, 1.35), 1.1, False, r(-0.3, 0.3)))
        blaetter('Efeu', L, k)
    for k in sorted({k for k, _ in ra}): g = zusammen([x for kk, x in ra if kk == k]); T.append(Teil('Ranke' + k, g[0], g[1], SEIL, k, g[2], dicht=0.4))
    # Moosbüschel und Laub an Ellbogen, Knien, Bartansatz
    L = []
    nb = sg(9, 5)
    for i in range(nb): a = i / nb * 5.2 - 2.4; p = F.auf((J['Elbow'] + A(np.sin(a) * 0.62, 0.12, np.cos(a) * 0.62))[None], None, 8)[0]; L.append(blatt(p, A(np.sin(a) * 0.35, -1, np.cos(a) * 0.35), A(np.sin(a), 0.2, np.cos(a)), r(0.36, 0.5), 1.1, True, r(-0.2, 0.2)))
    blaetter('Ellbogenlaub', L, 'Elbow', True)
    for k, sp_, L in juwel: g = zusammen(L); T.append(Teil('Juwel' + k, g[0], g[1], JUWEL, k, g[2], spiegel=sp_, dicht=1.3, glatt=5))
    for name, L, k, sp_ in B1:
        o = 0; V, Fa, Q, Nn = [], [], [], []; nr = 0
        for v, f, q, no in L: q = q.copy(); q[:, 2] = nr % 4; nr += 1; V.append(v); Fa.append(f + o); Q.append(q); Nn.append(no); o += len(v)
        T.append(Teil(name, np.vstack(V), np.vstack(Fa), GOLD if name == 'Goldlaub' else BLATT, k, np.vstack(Q), np.vstack(Nn), spiegel=sp_, gleich='goldblatt' if name == 'Goldlaub' else 'blatt'))
    return T
