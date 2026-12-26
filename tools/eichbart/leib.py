# Eichbart, der Waldriese: Rumpf, Arme, Beine, Füße. y oben, z vorn, x = seine linke Seite. Meter.
import numpy as np, time, sys
from feld import *
R = np.random.default_rng(41)
G = {   # Gelenke
 'Root': (0, 0, 0), 'Hip': (0, 2.5, -0.15), 'Chest': (0, 3.3, -0.15), 'Head': (0, 4.85, 0.62), 'Arm': (1.78, 4.72, -0.05), 'Elbow': (2.62, 3.32, 0.0), 'Hand': (2.86, 1.92, 0.55), 'Leg': (0.88, 2.35, -0.1), 'Knee': (1.2, 1.42, 0.22), 'Foot': (1.28, 0.55, -0.05) }
J = {k: np.array(v, np.float32) for k, v in G.items()}
def sp(p, s): return np.array([p[0] * s, p[1], p[2]], np.float32)
def baue(h=0.024):
    X = round(3.76 / h) * h; F = Feld((-X, -0.12, -2.0), (X, 5.95, 2.1), h); T = Feld((-3.76, -0.12, -2.0), (3.76, 5.95, 2.1), 0.05)
    def rumpf(F):
        F.ei((0, 2.62, -0.1), (1.12, 0.78, 0.86), 0.1); F.ei((0, 3.25, 0.02), (1.2, 0.9, 0.98), 0.25)
        F.ei((0, 4.12, -0.12), (1.68, 1.08, 1.12), 0.3); F.ei((0, 4.75, -0.6), (1.55, 0.78, 0.86), 0.3)
        for s in (-1, 1): F.ei((s * 0.72, 4.3, 0.62), (0.84, 0.58, 0.52), 0.12, dreh=drehung(0, 0, s * 0.18)); F.ei((s * 1.0, 3.35, 0.1), (0.42, 0.75, 0.7), 0.2)
        F.kapsel((0, 4.7, 0.05), (0, 5.05, 0.6), 0.78, 0.62, 0.25)
    def arm(F, s):
        a, e, m = sp(J['Arm'], s), sp(J['Elbow'], s), sp(J['Hand'], s)
        F.ei(a + A(s * 0.02, 0.03, 0), (0.84, 0.8, 0.84), 0.2); F.kapsel(a, e, 0.68, 0.5, 0.15); F.ei(a * 0.52 + e * 0.48 + A(s * 0.06, 0, 0.14), (0.5, 0.62, 0.5), 0.15)
        F.kapsel(e, m, 0.52, 0.66, 0.12); F.ei(e * 0.45 + m * 0.55 + A(s * 0.06, 0.05, -0.02), (0.72, 0.8, 0.72), 0.2, dreh=drehung(0.35)); F.ei(e + A(s * 0.08, 0, -0.18), (0.44, 0.44, 0.44), 0.12)
    def bein(F, s):
        l, k, f = sp(J['Leg'], s), sp(J['Knee'], s), sp(J['Foot'], s)
        F.kapsel(l, k, 0.72, 0.56, 0.15); F.ei(k + A(s * 0.03, 0.02, 0.14), (0.5, 0.5, 0.48), 0.12); F.kapsel(k, f, 0.55, 0.66, 0.12); F.ei(f + A(0, -0.12, 0.08), (0.74, 0.5, 0.8), 0.15)
        for w, L, r in ((-0.62, 1.05, 0.25), (-0.18, 1.32, 0.29), (0.26, 1.3, 0.28), (0.72, 1.02, 0.25), (2.55, 0.85, 0.24), (-2.6, 0.8, 0.23)):   # Wurzelzehen, vorn vier, hinten zwei
            d = A(np.sin(w * s + 0.12 * s), 0, np.cos(w * s + 0.12 * s)); P = spline([f + d * 0.3 + A(0, 0.02, 0), f + d * L * 0.62 + A(0, -0.16, 0), f + d * L + A(0, -0.38, 0), f + d * (L + 0.24) + A(0, -0.52, 0)], 12); F.schlauch(P, np.linspace(r * 1.15, r * 0.5, 12), 0.07)
    # Grundkörper je Glied (für Gewichte) und zusammen
    teile = {}
    for name, fn in (('Rumpf', lambda F: rumpf(F)), ('Arm1', lambda F: arm(F, 1)), ('Arm-1', lambda F: arm(F, -1)), ('Bein1', lambda F: bein(F, 1)), ('Bein-1', lambda F: bein(F, -1))):
        T.D[:] = 2.0; fn(T); teile[name] = T.D.copy()
    rumpf(F); [arm(F, s) for s in (-1, 1)]; [bein(F, s) for s in (-1, 1)]
    B = ndi.gaussian_filter(F.D, 1.2 * 0.026 / h)   # glatte Fassung zum Verlegen
    F.D = B.copy()
    # Fluss der Stränge
    def fluss(p, n):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; s = np.where(x < 0, -1, 1); v = np.zeros_like(p)
        dA = np.minimum(T.wert(p, teile['Arm1']), T.wert(p, teile['Arm-1'])); dB = np.minimum(T.wert(p, teile['Bein1']), T.wert(p, teile['Bein-1'])); dR = T.wert(p, teile['Rumpf'])
        ist = np.argmin(np.stack([dR, dA, dB]), 0)
        # Rumpf: von der Hüfte nach oben, zu den Schultern auffächernd; Brust quer zur Schulter
        q = weich(3.7, 4.6, y); v0 = np.stack([s * (0.25 + 1.5 * q) * (0.4 + abs(x)), 1.25 - 0.95 * q, 0 * x], -1); v0[:, 0] += 0.35 * np.sin(y * 2.1 + z * 1.3)
        a, e, m = [np.stack([s * J[k][0], 0 * x + J[k][1], 0 * x + J[k][2]], -1) for k in ('Arm', 'Elbow', 'Hand')]; ob = (y > J['Elbow'][1] + 0.1)[:, None]; ax = norm(np.where(ob, e - a, m - e)); v1 = ax + 0.42 * np.cross(ax, n) * s[:, None]
        l, k, f = [np.stack([s * J[k][0], 0 * x + J[k][1], 0 * x + J[k][2]], -1) for k in ('Leg', 'Knee', 'Foot')]; ob = (y > J['Knee'][1])[:, None]; ax = norm(np.where(ob, l - k, k - f)); fuss = (y < 0.62)[:, None]; v2 = np.where(fuss, norm(p - f) * A(1, 0.2, 1), ax + 0.3 * np.cross(ax, n) * s[:, None])
        return np.where((ist == 0)[:, None], v0, np.where((ist == 1)[:, None], v1, v2))
    # Saatpunkte gleichmäßig über die Oberfläche
    v, f = F.netz(); a = v[f]; fl = lang(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])) / 2; def_n = 2600; i = R.choice(len(f), def_n, p=fl / fl.sum()); S0 = v[f[i, 0]]; print('Fläche', fl.sum().round(1))
    gut = []; q = np.zeros((0, 3), np.float32)
    for p in S0:
        if len(q) == 0 or lang(q - p).min() > 0.2: q = np.vstack([q, p]); gut.append(p)
    S0 = np.array(gut); print('Stränge', len(S0)); t = time.time(); P = spuren(F, B, S0, fluss, 26, 0.055); print('Spuren', round(time.time() - t, 1))
    for i in range(P.shape[1]):
        n = int(R.integers(11, 27)); L = P[:n, i]; u = np.linspace(0, 1, n); gross = R.random(); r = (0.05 + 0.085 * gross ** 1.6) * np.sin(np.pi * np.clip(u * 0.92 + 0.05, 0, 1)) ** 0.55 * (1 - 0.3 * u); N = F.grad(L, B, F.h * 2); w = np.sin(u * 7 + i) * 0.02
        L = L + N * (r * R.uniform(-0.15, 0.35))[:, None] + np.cross(N, np.gradient(L, axis=0)) * w[:, None]; F.schlauch(L, r, 0.022)
    # große Leitwurzeln: von den Füßen über die Hüfte, vom Rücken über die Schultern auf die Arme, quer über die Brust
    for s in (-1, 1):
        for K, r in (([(1.75, 0.35, 0.35), (1.8, 1.2, 0.35), (1.62, 1.95, 0.45), (1.2, 2.7, 0.75), (0.7, 3.35, 1.02), (0.85, 4.0, 1.12)], 0.15), ([(0.75, 0.4, 0.55), (0.72, 1.3, 0.75), (0.62, 2.1, 0.62), (0.35, 2.75, 0.8)], 0.13), ([(0.35, 3.1, -1.0), (0.75, 3.9, -1.25), (1.35, 4.75, -1.1), (2.0, 5.2, -0.55), (2.55, 4.75, 0.0), (2.95, 4.0, 0.25), (3.05, 3.2, 0.45)], 0.17), ([(0.12, 3.75, 1.08), (0.7, 4.0, 1.18), (1.45, 4.35, 0.85), (2.15, 4.4, 0.75), (2.75, 3.9, 0.5), (3.15, 3.1, 0.3), (3.4, 2.4, 0.5)], 0.15), ([(1.6, 0.5, -0.5), (1.7, 1.4, -0.5), (1.3, 2.3, -0.75), (0.8, 3.1, -0.95), (0.3, 3.9, -1.2)], 0.15), ([(2.35, 3.4, -0.5), (2.75, 2.9, -0.55), (3.3, 2.5, -0.1), (3.4, 2.05, 0.6)], 0.13)):
            L = F.auf(spline([(x * s, y, z) for x, y, z in K], 34), B, 8); u = np.linspace(0, 1, 34); F.schlauch(L + F.grad(L, B) * 0.03, r * (0.35 + 0.75 * np.sin(np.pi * np.clip(u * 0.9 + 0.08, 0, 1))), 0.04)
    # Herzholz: Höhlung im Oberbauch, darüber Rippen aus Wurzeln
    F.ei((0, 3.34, 1.06), (0.46, 0.42, 0.42), 0.07, 'weg'); F.schlauch(np.stack([0.5 * np.sin(np.linspace(0, 2 * np.pi, 30)), 3.34 + 0.46 * np.cos(np.linspace(0, 2 * np.pi, 30)), 1.0 - 0.1 * np.cos(np.linspace(0, 4 * np.pi, 30))], -1), 0.1, 0.05)
    for s, a, b in ((1, 0.32, -0.38), (1, -0.02, -0.42), (-1, 0.36, -0.3), (-1, 0.06, -0.44)): F.schlauch(spline([(s * 0.5, 3.34 + a, 0.98), (s * 0.27, 3.34 + a * 0.55 - 0.02, 1.17), (s * 0.03, 3.34 + (a + b) / 2, 1.2), (-s * 0.12, 3.34 + b, 1.02)], 14), np.linspace(0.075, 0.035, 14), 0.025)
    # Aststümpfe und Splitter: Ellbogen, Schultern, Rücken, Knie
    for s in (-1, 1):
        for p, d, L, r in (((2.75, 3.4, -0.5), (0.35, 0.35, -1), 0.62, 0.17), ((2.95, 3.0, -0.42), (0.7, 0.1, -0.8), 0.42, 0.13), ((1.42, 1.62, 0.6), (0.4, 0.55, 0.8), 0.4, 0.14), ((0.62, 4.6, -1.42), (0.35, 0.7, -0.8), 0.5, 0.17), ((1.15, 5.1, -1.0), (0.5, 0.9, -0.5), 0.55, 0.16), ((0.4, 3.7, -1.25), (0.2, 0.3, -1), 0.32, 0.14)):
            a = np.array([p[0] * s, p[1], p[2]], np.float32); d = norm(np.array([d[0] * s, d[1], d[2]], np.float32)); F.kapsel(a - d * 0.25, a + d * L, r, r * 0.62, 0.09)
    # Glieder spiegelgleich (teilen sich das Bild), Rumpfmitte und Rücken eigen
    x, y, z = F.punkte(); w = (1 - weich(0.7, 1.15, abs(x))) * weich(2.1, 2.6, y); M = F.D[::-1].copy(); M[len(M) // 2:] = F.D[len(M) // 2:]; F.D = M + (F.D - M) * w.astype(np.float32)
    return F, B, T, teile
if __name__ == '__main__':
    import glb; t = time.time(); F, B, T, teile = baue(0.026 if len(sys.argv) < 2 else float(sys.argv[1])); v, f = F.netz(); print('Netz', len(v), len(f), round(time.time() - t, 1)); v2, f2 = einfach(v, f, 120000); n = F.grad(v2, ndi.gaussian_filter(F.D, 0.6)); glb.roh('../aus/leib.glb', [('Leib', v2, f2, n, (0.6, 0.45, 0.3))]); print(round(time.time() - t, 1))
