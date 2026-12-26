# Eichbart: Kopf, Unterkiefer, Bart und Pranke (linke Hand, die rechte wird gespiegelt)
import numpy as np, sys, time
from feld import *
from leib import J, sp
def bahn(F, K, r, k=0.02, n=18, auf=None, spitz=0.5, form=0.6):   # ein Strang durch die Punkte K, in der Mitte dick
    P = spline(K, n); u = np.linspace(0, 1, n); 
    if auf is not None: P = F.auf(P, auf, 6)
    F.schlauch(P, np.maximum(r * (spitz + (1 - spitz) * np.sin(np.pi * np.clip(u * form + (1 - form) * 0.5 + 0.02, 0, 1))), 0.012) if spitz >= 0 else r * np.linspace(1, 0.22, n) ** 0.8, k); return P
def streu(F, B, fluss, n, abst, r, laenge, ds, k, rng, maske=None, tief=(-0.2, 0.3)):
    v, f = F.netz(B); a = v[f]; fl = lang(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])); S0 = v[f[rng.choice(len(f), n, p=fl / fl.sum()), 0]]
    if maske is not None: S0 = S0[maske(S0)]
    q = np.zeros((0, 3), np.float32)
    for p in S0:
        if len(q) == 0 or lang(q - p).min() > abst: q = np.vstack([q, p])
    P = spuren(F, B, q, fluss, laenge[1], ds)
    for i in range(P.shape[1]):
        m = int(rng.integers(laenge[0], laenge[1] + 1)); L = P[:m, i]; u = np.linspace(0, 1, m); rr = (r[0] + (r[1] - r[0]) * rng.random() ** 1.6) * np.sin(np.pi * np.clip(u * 0.92 + 0.05, 0, 1)) ** 0.55; F.schlauch(L + F.grad(L, B) * (rr * rng.uniform(*tief))[:, None], rr, k)
    return len(q)

def schaedel(h=0.0145):
    R = np.random.default_rng(5); F = Feld((-1.3, 4.25, -0.05), (1.3, 6.65, 2.3), h)
    F.ei((0, 5.35, 0.95), (0.78, 0.82, 0.74), 0.1); F.ei((0, 5.02, 1.2), (0.72, 0.5, 0.58), 0.15); F.kapsel((0, 4.9, 0.3), (0, 5.2, 0.9), 0.62, 0.6, 0.2)
    for s in (-1, 1): F.ei((s * 0.56, 5.05, 1.42), (0.27, 0.21, 0.26), 0.1); F.ei((s * 0.62, 5.5, 1.0), (0.3, 0.42, 0.4), 0.12)
    F.ei((0, 4.98, 1.62), (0.4, 0.2, 0.26), 0.1)
    B = ndi.gaussian_filter(F.D, 1.5)
    fl = lambda p, n: np.stack([np.sign(p[:, 0]) * (0.25 + 0.9 * abs(p[:, 0])), -0.5 + 1.6 * weich(5.0, 5.6, p[:, 1]), 0.5 - 0.9 * weich(1.0, 1.5, p[:, 2])], -1)
    streu(F, B, fl, 1500, 0.1, (0.022, 0.06), (8, 18), 0.035, 0.012, R, lambda p: ~((abs(p[:, 0]) < 0.55) & (p[:, 1] > 5.15) & (p[:, 1] < 5.5) & (p[:, 2] > 1.3)))
    F.D = np.minimum(F.D, F.fern)
    for s in (-1, 1):
        F.ei((s * 0.36, 5.3, 1.76), (0.27, 0.185, 0.32), 0.05, 'weg', dreh=drehung(0, 0, s * 0.2))
        # Brauen: schwere Holzwülste, innen tief, außen hoch
        for dy, dz, r in ((0, 0, 0.125), (0.13, -0.03, 0.1), (0.24, -0.12, 0.08)): bahn(F, [(s * 0.02, 5.43 + dy * 0.8, 1.76 + dz), (s * 0.2, 5.5 + dy, 1.86 + dz), (s * 0.47, 5.66 + dy, 1.74 + dz), (s * 0.78, 5.9 + dy, 1.4 + dz), (s * 0.98, 6.14 + dy, 1.05 + dz)], r, 0.03, 22, spitz=0.45)
        bahn(F, [(s * 0.12, 5.15, 1.84), (s * 0.34, 5.07, 1.82), (s * 0.58, 5.13, 1.66), (s * 0.75, 5.32, 1.4)], 0.062, 0.02, 18); bahn(F, [(s * 0.2, 5.08, 1.8), (s * 0.45, 5.03, 1.74), (s * 0.72, 5.12, 1.5), (s * 0.86, 5.35, 1.15)], 0.08, 0.025, 18)
        F.ei((s * 0.15, 5.05, 1.9), (0.115, 0.095, 0.13), 0.04); F.ei((s * 0.1, 4.98, 1.99), (0.05, 0.035, 0.06), 0.02, 'weg')
        for p, d, L, r in (((0.8, 5.25, 0.95), (0.9, 0.35, -0.2), 0.42, 0.13), ((0.78, 5.05, 0.8), (0.9, 0.0, -0.35), 0.3, 0.1)): a = A(p[0] * s, p[1], p[2]); F.kapsel(a - A(0.1 * s, 0, 0), a + norm(A(d[0] * s, d[1], d[2])) * L, r, 0.015, 0.05)   # Splitterohren
    F.kapsel((0, 5.5, 1.74), (0, 5.12, 1.97), 0.095, 0.155, 0.05); bahn(F, [(0.02, 5.62, 1.72), (-0.03, 5.4, 1.88), (0.03, 5.2, 2.02)], 0.05, 0.02, 14)
    B2 = ndi.gaussian_filter(F.D, 1.0); streu(F, B2, lambda p, n: np.stack([np.sign(p[:, 0]) * (0.5 + 0.6 * abs(p[:, 0])), 0.35 + 1.1 * weich(5.35, 5.7, p[:, 1]), -0.3 + 0 * p[:, 0]], -1), 2600, 0.075, (0.012, 0.03), (7, 16), 0.03, 0.007, R, lambda p: ~((abs(p[:, 0]) < 0.62) & (p[:, 1] > 5.1) & (p[:, 1] < 5.48) & (p[:, 2] > 1.35)), (0.1, 0.5))
    F.ei((0, 4.7, 1.55), (0.46, 0.2, 0.52), 0.05, 'weg')   # Mundhöhle
    for x, L, r in ((-0.33, 0.13, 0.05), (-0.17, 0.1, 0.05), (0.02, 0.11, 0.055), (0.2, 0.1, 0.05), (0.36, 0.14, 0.05)): F.kapsel((x, 4.92, 1.78 - abs(x) * 0.35), (x * 1.02, 4.86 - L, 1.8 - abs(x) * 0.35), r, 0.012, 0.015)
    return F
def kiefer(h=0.0145):
    R = np.random.default_rng(6); F = Feld((-0.95, 3.95, 0.4), (0.95, 5.35, 2.2), h)
    F.ei((0, 4.66, 1.2), (0.62, 0.3, 0.66), 0.1); F.ei((0, 4.5, 1.62), (0.42, 0.26, 0.3), 0.12); [F.kapsel((s * 0.55, 4.72, 1.35), (s * 0.66, 5.0, 0.85), 0.15, 0.16, 0.1) for s in (-1, 1)]
    F.ei((0, 4.88, 1.42), (0.4, 0.17, 0.5), 0.05, 'weg'); B = ndi.gaussian_filter(F.D, 1.5)
    streu(F, B, lambda p, n: np.stack([np.sign(p[:, 0]) * 0.9, 0.3 + 0 * p[:, 0], -0.5 + 0 * p[:, 0]], -1), 500, 0.1, (0.02, 0.05), (8, 16), 0.035, 0.012, R, lambda p: p[:, 1] < 4.72)
    for s in (-1, 1):
        bahn(F, [(0, 4.72, 1.93), (s * 0.25, 4.74, 1.88), (s * 0.48, 4.82, 1.66), (s * 0.6, 4.95, 1.35)], 0.075, 0.025, 16)
        bahn(F, [(s * 0.4, 4.68, 1.76), (s * 0.52, 4.82, 1.9), (s * 0.6, 4.96, 1.95), (s * 0.62, 5.09, 1.9)], 0.115, 0.02, 14, spitz=-1)   # Hauer
        for x, L in ((0.09, 0.1), (0.22, 0.12)): F.kapsel((s * x, 4.72, 1.88 - x * 0.1), (s * x, 4.8 + L, 1.9 - x * 0.1), 0.052, 0.012, 0.015)
    return F
def bart(h=0.0175, was='voll'):
    R = np.random.default_rng(8); F = Feld((-1.35, 2.85, 0.7), (1.35, 5.25, 2.35), h)
    # Schnauzbart
    for s in (-1, 1) if was == 'schnauz' else ():
        for i, (r, dx, dy, dz) in enumerate(((0.115, 0, 0, 0), (0.095, -0.06, -0.1, -0.05), (0.085, 0.07, 0.07, -0.06), (0.07, 0.02, -0.16, 0.02))): bahn(F, [(s * 0.05, 4.98 + dy * 0.4, 1.97 + dz), (s * (0.34 + dx), 4.99 + dy, 1.98 + dz), (s * (0.72 + dx), 4.76 + dy, 1.84 + dz), (s * (0.93 + dx * 1.6), 4.36 + dy * 1.5, 1.72 + dz), (s * (0.95 + dx * 2.4), 3.98 + dy * 2.4, 1.78 + dz), (s * (1.06 + dx * 3), 3.74 + dy * 2.6, 1.9 + dz)], r, 0.022, 26, spitz=-1)
    if was == 'schnauz': return F
    # Vollbart: Lagen dicker Wurzelzöpfe vom Kinn, in der Mitte am längsten
    for lage, (n, w, z0, y0, L, r) in enumerate(((13, 1.28, 1.2, 4.86, 0.92, 0.15), (11, 1.08, 1.5, 4.68, 1.08, 0.155), (9, 0.8, 1.74, 4.55, 1.12, 0.145), (5, 0.4, 1.86, 4.5, 0.92, 0.115))):
        for i in range(n):
            u = (i / (n - 1) - 0.5) * 2 + R.uniform(-0.04, 0.04); x = u * w * 0.62; l = L * (1 - 0.38 * u * u) * R.uniform(0.84, 1.1); z = z0 - 0.35 * abs(u) ** 1.6; q = R.uniform(-0.07, 0.07); K = [(x, y0 + 0.14 * abs(u), z), (x * 1.16 + q, y0 - l * 0.28, z + 0.13), (x * 1.2 - q * 1.2, y0 - l * 0.56, z + 0.1 - 0.03 * lage), (x * 1.02 + q, y0 - l * 0.82, z + 0.03), (x * 0.9 + q * 2.2, y0 - l, z + R.uniform(0.0, 0.14))]
            rr = r * R.uniform(0.82, 1.15); P = spline(K, 26); uu = np.linspace(0, 1, 26); F.schlauch(P, rr * np.clip(1.05 - uu, 0.1, 1) ** 0.62 * (0.75 + 0.25 * weich(0, 0.25, uu)), 0.014)
            for m in range(3):   # Fasern im Zopf
                a = m * 2.1 + i; N = np.stack([np.cos(a + uu * 3.5), 0 * uu, np.sin(a + uu * 3.5)], -1).astype(np.float32); F.schlauch(P + N * (rr * np.clip(1.05 - uu, 0.1, 1) ** 0.62 * 0.8)[:, None], 0.034 * np.clip(1.1 - uu, 0.25, 1), 0.008)
    F.ei((0, 4.55, 1.45), (0.5, 0.28, 0.4), 0.05); return F
# Hand: Rahmen d = nach unten, o = nach außen (Handrücken), v = nach vorn (Daumenseite)
Dn = norm(A(0.06, -0.95, 0.3)); Vn = norm(np.cross(Dn, A(1, 0, 0.0)) * -1); On = np.cross(Dn, Vn) * -1
if Vn[2] < 0: Vn = -Vn
On = norm(np.cross(Vn, Dn)); On = On if On[0] > 0 else -On
H0 = J['Hand']; hp = lambda d, o, v: H0 + Dn * d + On * o + Vn * v
FING = [(0.47, 1.06), (0.155, 1.14), (-0.165, 1.1), (-0.47, 0.96)]
def finger(F, P, r, nr, gelenk, k=0.018):   # Holzfinger: Glieder mit dicken Knöcheln, Rindenfasern, helle Kralle
    n = len(P); u = np.linspace(0, 1, n); R = r * (1 - 0.2 * u) * (0.86 + sum(0.26 * np.exp(-((u - g) / 0.07) ** 2) for g in gelenk)); R[u > 0.86] *= 0.8; F.schlauch(P, R, k); T = norm(np.gradient(P, axis=0)); a = norm(np.cross(T, Vn)); b = np.cross(T, a)
    for q in range(6): w = q * 1.05 + nr + 0.5 * np.sin(u * 5 + q); N = np.cos(w)[:, None] * a + np.sin(w)[:, None] * b; m = slice(2, int(n * 0.84)); F.schlauch((P + N * (R * 0.86)[:, None])[m], (0.045 * np.sin(np.linspace(0.25, 2.9, n)) + 0.008)[m], 0.008)
    e, t = P[-1], T[-1]; F.schlauch(np.stack([e - t * 0.1 * r / 0.2, e + t * 0.09, e + t * 0.18 - a[-1] * 0.02, e + t * 0.26 - a[-1] * 0.05]), [r * 0.6, r * 0.5, r * 0.3, 0.012], 0.012)
def hand(h=0.0155):
    R = np.random.default_rng(9); F = Feld((1.75, -0.1, -0.6), (4.0, 2.45, 2.25), h); M = np.stack([On, Dn, Vn])   # Spalten im Kasten = Achsen
    F.kapsel(hp(-0.35, 0, 0), hp(0.1, 0, 0), 0.52, 0.5, 0.12); F.kasten(hp(0.4, 0.02, 0), (0.37, 0.48, 0.66), 0.22, 0.1, dreh=M.T); F.ei(hp(0.35, 0.22, 0), (0.34, 0.5, 0.62), 0.12, dreh=M.T)
    B = ndi.gaussian_filter(F.D, 1.5); streu(F, B, lambda p, n: Dn + 0 * p + 0.25 * np.cross(np.broadcast_to(Dn, p.shape), n), 900, 0.1, (0.025, 0.065), (10, 20), 0.04, 0.013, R)
    G = {}
    for i, (v, l) in enumerate(FING):
        K = [hp(0.6, 0.12, v * 0.92), hp(0.94, 0.2, v), hp(0.94 + 0.34 * l, 0.03, v * 1.02), hp(0.97 + 0.42 * l, -0.28, v), hp(0.86 + 0.28 * l, -0.54, v * 0.94), hp(0.68 + 0.2 * l, -0.66, v * 0.9)]; P = spline(K, 30); G[i] = P; finger(F, P, 0.192 * l, i, (0.2, 0.47, 0.72))
        F.ei(P[6] + On * 0.07, (0.21 * l, 0.21 * l, 0.19), 0.03)
    P = spline([hp(-0.02, 0.02, 0.42), hp(0.24, -0.1, 0.78), hp(0.52, -0.3, 0.86), hp(0.8, -0.5, 0.7), hp(0.95, -0.64, 0.44)], 26); G['D'] = P; finger(F, P, 0.245, 7, (0.42, 0.74), 0.05)
    return F, G
if __name__ == '__main__':
    import glb; t = time.time(); L = []
    for name, F, c, z in (('Kopf', schaedel(), (0.62, 0.45, 0.3), 60000), ('Kiefer', kiefer(), (0.55, 0.4, 0.27), 20000), ('Bart', bart(), (0.4, 0.5, 0.25), 40000), ('Hand', hand()[0], (0.6, 0.45, 0.3), 40000)):
        v, f = F.netz(); v, f = einfach(v, f, z); L.append((name, v, f, F.grad(v, ndi.gaussian_filter(F.D, 0.6)), c)); print(name, round(time.time() - t, 1))
    glb.roh('../aus/kopf.glb', L)
