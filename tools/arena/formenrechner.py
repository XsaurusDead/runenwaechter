"""Schneller Formenrechner (numba): Körper aus weich verschmolzenen Kegeln und Ellipsoiden, dazu 3D-Rauschen und Strähnen."""
import numpy as np
from numba import njit, prange

SP = 34   # Spalten je Form: 0 Art, 1-3 a, 4-6 b, 7 ra, 8 rb, 9 sx, 10 sy, 11-13 Seite, 14-16 quer, 17-25 Drehung, 26-28 Radien, 29 k, 30 Rechenart, 31 L², 32 Rundung


@njit(fastmath=True, cache=True)
def _form(x, y, z, q):
    if q[0] < 0.5:   # runder Kegel a→b, Querschnitt gestaucht
        ax, ay, az = q[4] - q[1], q[5] - q[2], q[6] - q[3]; vx, vy, vz = x - q[1], y - q[2], z - q[3]; t = (vx * ax + vy * ay + vz * az) / q[31]; t = 0.0 if t < 0 else 1.0 if t > 1 else t
        vx -= t * ax; vy -= t * ay; vz -= t * az; r = q[7] + (q[8] - q[7]) * t
        if q[9] == 1.0 and q[10] == 1.0: return np.sqrt(vx * vx + vy * vy + vz * vz) - r
        s = vx * q[11] + vy * q[12] + vz * q[13]; u = vx * q[14] + vy * q[15] + vz * q[16]; wx, wy, wz = vx - s * q[11] - u * q[14], vy - s * q[12] - u * q[15], vz - s * q[13] - u * q[16]; e2 = wx * wx + wy * wy + wz * wz
        return (np.sqrt((s / q[9]) ** 2 + (u / q[10]) ** 2 + e2) - r) * min(q[9], q[10], 1.0)
    vx, vy, vz = x - q[1], y - q[2], z - q[3]; a = vx * q[17] + vy * q[20] + vz * q[23]; b = vx * q[18] + vy * q[21] + vz * q[24]; c = vx * q[19] + vy * q[22] + vz * q[25]
    if q[0] < 1.5:   # Ellipsoid
        k0 = np.sqrt((a / q[26]) ** 2 + (b / q[27]) ** 2 + (c / q[28]) ** 2); k1 = np.sqrt((a / q[26] ** 2) ** 2 + (b / q[27] ** 2) ** 2 + (c / q[28] ** 2) ** 2); return k0 * (k0 - 1.0) / max(k1, 1e-9)
    f = q[32]; dx, dy, dz = abs(a) - q[26] + f, abs(b) - q[27] + f, abs(c) - q[28] + f; ox, oy, oz = max(dx, 0), max(dy, 0), max(dz, 0); return np.sqrt(ox * ox + oy * oy + oz * oz) + min(max(dx, dy, dz), 0.0) - f   # Quader mit runden Kanten


@njit(fastmath=True, cache=True)
def _punkt(x, y, z, Q):
    d = 1e9
    for i in range(len(Q)):
        e = _form(x, y, z, Q[i]); k = Q[i, 29]; o = Q[i, 30]
        if o < 0.5:
            h = max(k - abs(d - e), 0.0) / k; d = min(d, e) - h * h * k * 0.25
        elif o < 1.5: e = -e; h = max(k - abs(d - e), 0.0) / k; d = max(d, e) + h * h * k * 0.25
        else: h = max(k - abs(d - e), 0.0) / k; d = max(d, e) + h * h * k * 0.25
    return d


@njit(parallel=True, fastmath=True, cache=True)
def werte(P, Q):
    o = np.empty(len(P))
    for i in prange(len(P)): o[i] = _punkt(P[i, 0], P[i, 1], P[i, 2], Q)
    return o


@njit(parallel=True, fastmath=True, cache=True)
def einzeln(P, Q):
    o = np.empty((len(P), len(Q)), np.float32)
    for i in prange(len(P)):
        for j in range(len(Q)): o[i, j] = _form(P[i, 0], P[i, 1], P[i, 2], Q[j])
    return o


@njit(fastmath=True, cache=True)
def _h(i, j, k, s):
    n = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; n = ((n ^ (n >> 15)) * 2246822519) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 8388607.5 - 1.0


@njit(fastmath=True, cache=True)
def _n3(x, y, z, s):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); u, v, w = x - i, y - j, z - k; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); w = w * w * w * (w * (w * 6 - 15) + 10)
    a = _h(i, j, k, s) * (1 - u) + _h(i + 1, j, k, s) * u; b = _h(i, j + 1, k, s) * (1 - u) + _h(i + 1, j + 1, k, s) * u; c = _h(i, j, k + 1, s) * (1 - u) + _h(i + 1, j, k + 1, s) * u; d = _h(i, j + 1, k + 1, s) * (1 - u) + _h(i + 1, j + 1, k + 1, s) * u
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w


@njit(parallel=True, fastmath=True, cache=True)
def nz(P, f, s=1, okt=2):
    """Weiches 3D-Rauschen, etwa −1…1."""
    o = np.empty(len(P))
    for i in prange(len(P)):
        a, g, t = 0.0, f, 1.0
        for k in range(okt): a += t * _n3(P[i, 0] * g + 17.3 * k, P[i, 1] * g - 9.1 * k, P[i, 2] * g + 4.7 * k, s + k); g *= 2.03; t *= 0.5
        o[i] = a * 1.5
    return o


@njit(parallel=True, fastmath=True, cache=True)
def zellen(P, f, s=1):
    """Zellmuster (Schuppen, Steine): Abstand zur nächsten und zur zweitnächsten Zelle, Kennzahl der Zelle."""
    o = np.empty((len(P), 3))
    for i in prange(len(P)):
        x, y, z = P[i, 0] * f, P[i, 1] * f, P[i, 2] * f; a, b, c = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); d1, d2, w = 9.0, 9.0, 0.0
        for p in range(a - 1, a + 2):
            for q in range(b - 1, b + 2):
                for r in range(c - 1, c + 2):
                    dx, dy, dz = p + 0.5 + 0.42 * _h(p, q, r, s) - x, q + 0.5 + 0.42 * _h(p, q, r, s + 7) - y, r + 0.5 + 0.42 * _h(p, q, r, s + 13) - z; d = np.sqrt(dx * dx + dy * dy + dz * dz)
                    if d < d1: d2 = d1; d1 = d; w = _h(p, q, r, s + 19)
                    elif d < d2: d2 = d
        o[i, 0] = d1; o[i, 1] = d2; o[i, 2] = w
    return o


@njit(parallel=True, fastmath=True, cache=True)
def straehnen(P, D, Q, idx, f, streck, s, okt, scharf):
    """Strähnen entlang der Achse der beiden nächsten Formen (weich überblendet). D: Abstände je Form, idx: Formen, die mitzählen."""
    o = np.empty(len(P))
    for i in prange(len(P)):
        m1, m2, e1, e2 = 0, 0, 1e9, 1e9
        for j in idx:
            d = D[i, j]
            if d < e1: m2, e2 = m1, e1; m1, e1 = j, d
            elif d < e2: m2, e2 = j, d
        sm, sw = 0.0, 0.0; br = 0.03 * abs(Q[m1, 7] + Q[m1, 26]) + 1e-6
        for n in range(2):
            j = m1 if n == 0 else m2; w = 1.0 if n == 0 else np.exp(-(e2 - e1) / (br * 6)); q = Q[j]
            if q[0] < 0.5: ax, ay, az = q[4] - q[1], q[5] - q[2], q[6] - q[3]
            else: ax, ay, az = q[11], q[12], q[13]
            l = np.sqrt(ax * ax + ay * ay + az * az) + 1e-9; ax /= l; ay /= l; az /= l; x, y, z = P[i, 0] - q[1], P[i, 1] - q[2], P[i, 2] - q[3]; t = x * ax + y * ay + z * az; k = t * (1 - streck); x -= k * ax; y -= k * ay; z -= k * az
            a, g, u = 0.0, f, 1.0
            for c in range(okt): a += u * _n3(x * g + 3.1 * j, y * g + 1.7 * c, z * g - 2.3 * j, s + c); g *= 2.1; u *= 0.55
            sm += w * a; sw += w
        v = sm / sw * 1.5; o[i] = v if scharf == 0 else 1 - 2 * abs(v) ** scharf
    return o


@njit(fastmath=True, cache=True)
def raster(UV, F, n, tid, B):
    """Dreiecke im Texturraum füllen: tid = Dreieck je Bildpunkt (−1 leer), B = baryzentrische Lage."""
    for t in range(len(F)):
        a, b, c = F[t, 0], F[t, 1], F[t, 2]; x0, y0, x1, y1, x2, y2 = UV[a, 0] * n - 0.5, UV[a, 1] * n - 0.5, UV[b, 0] * n - 0.5, UV[b, 1] * n - 0.5, UV[c, 0] * n - 0.5, UV[c, 1] * n - 0.5; A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(A) < 1e-9: continue
        for y in range(max(0, int(min(y0, y1, y2)) - 1), min(n, int(max(y0, y1, y2)) + 3)):
            for x in range(max(0, int(min(x0, x1, x2)) - 1), min(n, int(max(x0, x1, x2)) + 3)):
                u = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / A; v = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / A; w = 1 - u - v; e = min(u, v, w); rand = -0.75 * (abs(x1 - x0) + abs(x2 - x0) + abs(y1 - y0) + abs(y2 - y0)) / abs(A)
                if e >= -1e-6 or (e > max(rand, -0.6) and tid[y, x] < 0): tid[y, x] = t; B[y, x, 0] = u; B[y, x, 1] = v; B[y, x, 2] = w
