# Geweih (eine Seite) und geflochtener Kranz als Volumen
from feld import *
from kopf import bahn, streu
def baue(h=0.02):
    R = np.random.default_rng(21); G = {}; F = Feld((0.2, 5.55, -0.4), (3.05, 7.85, 1.75), h); H = spline([(0.42, 5.98, 0.72), (0.98, 6.3, 0.5), (1.6, 6.46, 0.42), (2.15, 6.78, 0.52), (2.42, 7.32, 0.78)], 34); G['haupt'] = H; r = np.linspace(0.185, 0.05, 34)
    Z = [(H, r)] + [(spline(K, 18), np.linspace(a, 0.035, 18)) for K, a in (([H[8], (1.02, 6.7, 0.85), (0.98, 7.05, 1.2), (1.08, 7.38, 1.35)], 0.115), ([H[14], (1.42, 6.85, 0.3), (1.38, 7.25, 0.32), (1.52, 7.62, 0.5)], 0.11), ([H[20], (2.35, 6.52, 0.25), (2.7, 6.72, 0.2), (2.88, 7.05, 0.32)], 0.1), ([H[25], (1.98, 7.15, 0.75), (1.88, 7.45, 1.0)], 0.075), ([H[4], (0.72, 6.35, 1.0), (0.7, 6.55, 1.25)], 0.09))]
    for P, q in Z:
        F.schlauch(P, q, 0.05); T = norm(np.gradient(P, axis=0)); a = norm(np.cross(T, A(0.2, 0.1, 1))); b = np.cross(T, a); u = np.linspace(0, 1, len(P))
        for k in range(4): w = k * 1.57 + u * 4.5; N = np.cos(w)[:, None] * a + np.sin(w)[:, None] * b; F.schlauch(P + N * (q * 0.8)[:, None], q * 0.42 + 0.004, 0.01)
    G['alle'] = [P for P, _ in Z]; c = A(0, 5.82, -0.92); n = 1.42; G['kranz_mitte'], G['kranz_r'] = c, n; Kn = norm(A(0, 0.12, 1)); U = A(1, 0, 0); V = np.cross(Kn, U)
    K = Feld((-1.85, 3.95, -1.5), (1.85, 7.7, -0.3), h * 1.1); a = np.linspace(0, 2 * np.pi, 97)
    for k in range(4): w = a * 7 + k * np.pi / 2; d = np.cos(a)[:, None] * U + np.sin(a)[:, None] * V; K.schlauch(c + d * (n + 0.095 * np.cos(w))[:, None] + Kn * (0.095 * np.sin(w))[:, None], 0.074 + 0.012 * np.sin(a * 5 + k), 0.014)
    for i in range(9): t = i / 9 * 2 * np.pi + 0.3; d = np.cos(t) * U + np.sin(t) * V; q = -np.sin(t) * U + np.cos(t) * V; K.schlauch(spline([c + d * n, c + d * (n + 0.18) + q * 0.16, c + d * (n + 0.3) + q * 0.4 + Kn * R.uniform(-0.1, 0.1)], 9), np.linspace(0.05, 0.015, 9), 0.02)
    for x in (-0.55, 0.55): K.schlauch(spline([(x, 4.1, -0.95), (x * 1.1, 4.35, -1.15), c - V * np.sqrt(n * n - x * x * 1.3) + U * x * 1.14], 12), np.linspace(0.12, 0.085, 12), 0.04)   # Halterung am Rücken
    return F, K, G
