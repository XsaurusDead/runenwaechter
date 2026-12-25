# KIT=pc|mobil python3 blumen.py <Arbeitsordner mit kacheln.json und blumen*.webp> <ziel.glb>
# Blumen, Klee, Farne und Blattpflanzen der Wiese: gebogene Blätter und Blüten als echte Form, je Pflanze nah, _mittel und _fern. Maße wie die bisherigen MH_-Bausteine.
import numpy as np, json, struct, os, sys, zlib
ORD, ZIEL = sys.argv[1:3]; MOBIL = os.environ.get('KIT') == 'mobil'; K = json.load(open(ORD + '/kacheln.json')); PI = np.pi; V3 = lambda *a: np.array(a, float); HOCH = V3(0, 1, 0)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def lin(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def misch(a, b, t): t = np.clip(np.asarray(t, float), 0, 1)[..., None]; return a * (1 - t) + b * t
STARK = 1.5
class Netz:
    def __init__(s): s.P, s.N, s.U, s.C, s.I, s.n = [], [], [], [], [], 0
    def dazu(s, P, N, U, C, I):
        P = np.asarray(P, float).reshape(-1, 3); s.P.append(P); s.N.append(norm(np.asarray(N, float).reshape(-1, 3))); s.U.append(np.asarray(U, float).reshape(-1, 2)); s.C.append(np.broadcast_to(np.asarray(C, float), P.shape).copy()); s.I.append(np.asarray(I, int).reshape(-1, 3) + s.n); s.n += len(P)
    def fertig(s): return [np.concatenate(x) for x in (s.P, s.N, s.U, s.C, s.I)]
    def setze(s, o, wohin, dreh=0, mass=1, hell=1.0):   # ein fertiges Netz verschoben, gedreht und skaliert übernehmen
        P, N, U, C, I = o; c, n = np.cos(dreh), np.sin(dreh); R = np.array([[c, 0, n], [0, 1, 0], [-n, 0, c]]); s.dazu(P @ R.T * mass + wohin, N @ R.T, U, C * hell, I)
def uv(kachel, a, b): x, y, w, h = K[kachel]; r = 3; return np.stack([(x + r + np.clip(a, 0, 1) * (w - 2 * r)) / 1024, (y + r + np.clip(b, 0, 1) * (h - 2 * r)) / 1024], -1)
# Blatt oder Blütenblatt: Mittellinie ab O in Richtung D (waagerecht) und U (hoch), Winkel w0 -> w1 über die Länge
def blatt(X, O, D, U, L, B, prof, w0, w1, kachel, farbe, ts, nx, tasse=0.0, welle=0.0, spitz=True, weich=0.45, phase=0.0, dreh=0.0, zack=0.0):
    ts = np.asarray(ts, float); D, U = norm(D), norm(U); M = 24; f = np.linspace(0, 1, M + 1); w = w0 + (w1 - w0) * f ** 1.2; sch = (np.cos(w)[:, None] * D + np.sin(w)[:, None] * U) * L / M; c = np.concatenate([[np.zeros(3)], np.cumsum((sch[1:] + sch[:-1]) / 2, 0)]) + O; W = norm(np.cross(D, U)); reihen = []; P, T, SS, ein = [], [], [], []
    for t in ts:
        i = min(M, int(round(t * M))); r = norm(sch[i]); h = norm(np.cross(W, r)); h = h if h @ (np.cos(w[i]) * U - np.sin(w[i]) * D) > 0 else -h; b = B * prof(t); eng = b < 0.04 * B; sp = [0.0] if eng else np.linspace(-1, 1, nx + 1); z = []; q = dreh * t; Wd = W * np.cos(q) + h * np.sin(q); hd = h * np.cos(q) - W * np.sin(q)
        for s in sp: z.append(len(P)); P.append(c[i] + Wd * s * b + hd * (tasse * b * s * s + welle * b * np.sin(phase + s * 5.0 + t * 4.0) * t * (0.35 + 0.65 * abs(s)))); T.append(t); SS.append(s); ein.append(hd)
        reihen.append(z)
    I = []
    for a, b in zip(reihen[:-1], reihen[1:]):
        if len(a) == 1 and len(b) == 1: continue
        if len(a) == 1: I += [(a[0], b[j + 1], b[j]) for j in range(len(b) - 1)]
        elif len(b) == 1: I += [(a[j], a[j + 1], b[0]) for j in range(len(a) - 1)]
        else:
            for j in range(len(a) - 1): I += [(a[j], a[j + 1], b[j + 1]), (a[j], b[j + 1], b[j])]
    if not I: return
    P, T, SS, H = np.array(P), np.array(T), np.array(SS), np.array(ein); I = np.array(I); n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); g = np.einsum('ij,ij->i', n, H[I[:, 0]]); n = np.where((g < 0)[:, None], -n, n); N = np.zeros_like(P)
    for j in range(3): np.add.at(N, I[:, j], n)
    N = norm(norm(N) * (1 - weich) + HOCH * weich); X.dazu(P, N, uv(kachel, (SS + 1) / 2, T), farbe(T, SS), I)
def rohr(X, pts, rad, seiten, farbe, kachel='stiel'):   # Stiel entlang einer Punktfolge
    pts = np.asarray(pts, float); n = len(pts); rad = np.broadcast_to(np.asarray(rad, float), n); tg = norm(np.gradient(pts, axis=0)); t = np.linspace(0, 1, n)
    if seiten < 3:   # ferne Stiele: ein schmales Band
        a = V3(1, 0, 0.4); a = a / np.linalg.norm(a); P = np.concatenate([pts - a * rad[:, None] * 1.1, pts + a * rad[:, None] * 1.1]); I = [q for i in range(n - 1) for q in ((i, i + n, i + n + 1), (i, i + n + 1, i + 1))]; X.dazu(P, np.tile(V3(0.2, 0.8, 0.5), (2 * n, 1)), uv(kachel, np.repeat([0.2, 0.8], n), np.tile(t, 2)), farbe(np.tile(t, 2), np.zeros(2 * n)), I); return
    e = norm(np.cross(tg, V3(0.13, 0.05, 1))); f = np.cross(tg, e); w = np.arange(seiten + 1) / seiten * 2 * PI; o = (np.cos(w)[None, :, None] * e[:, None] + np.sin(w)[None, :, None] * f[:, None]); P = pts[:, None] + o * rad[:, None, None]; m = seiten + 1
    I = [q for i in range(n - 1) for j in range(seiten) for q in ((i * m + j, i * m + j + 1, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j))]; T = np.repeat(t, m); X.dazu(P, o * 0.7 + HOCH * 0.45, uv(kachel, np.tile(np.abs((np.arange(m) / seiten * 2) % 2 - 1), n), T), farbe(T, np.zeros(len(T))), I)
def bogen(a, b, n, durch=0.06, seite=None):   # leicht geschwungene Linie
    t = np.linspace(0, 1, n)[:, None]; s = V3(1, 0, 0) if seite is None else seite; return a * (1 - t) + b * t + s * np.sin(t * PI) * durch + HOCH * 0
def kuppel(X, c, r, hoch, seiten, ringe, farbe, kachel='mitte', ax=HOCH):   # Blütenmitte
    ax = norm(ax); e = norm(np.cross(ax, V3(0.31, 0.02, 1))); f = np.cross(ax, e); P, N, U, T = [c + ax * hoch], [ax], [(0.5, 0.5)], [1.0]
    for i in range(1, ringe + 1):
        a = i / ringe * PI / 2
        for j in range(seiten): w = j / seiten * 2 * PI; o = e * np.cos(w) + f * np.sin(w); P.append(c + o * r * np.sin(a) + ax * hoch * np.cos(a)); N.append(o * np.sin(a) + ax * (np.cos(a) + 0.35)); U.append((0.5 + 0.48 * i / ringe * np.cos(w), 0.5 + 0.48 * i / ringe * np.sin(w))); T.append(1 - i / ringe)
    I = [(0, 1 + j, 1 + (j + 1) % seiten) for j in range(seiten)] + [q for i in range(1, ringe) for j in range(seiten) for q in ((1 + (i - 1) * seiten + j, 1 + i * seiten + j, 1 + i * seiten + (j + 1) % seiten), (1 + (i - 1) * seiten + j, 1 + i * seiten + (j + 1) % seiten, 1 + (i - 1) * seiten + (j + 1) % seiten))]
    U = np.array(U); X.dazu(P, N, uv(kachel, U[:, 0], U[:, 1]), farbe(np.array(T), np.zeros(len(T))), I)
def kugel(X, c, r, seiten, ringe, farbe, kachel='mitte', yf=1.0):
    P, N, U = [], [], []
    for i in range(ringe + 1):
        a = i / ringe * PI
        for j in range(seiten + 1): w = j / seiten * 2 * PI; o = V3(np.sin(a) * np.cos(w), np.cos(a), np.sin(a) * np.sin(w)); P.append(c + o * r * V3(1, yf, 1)); N.append(o + HOCH * 0.3); U.append((abs((j / seiten * 2) % 2 - 1), i / ringe))
    m = seiten + 1; I = [q for i in range(ringe) for j in range(seiten) for q in (((i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1),) if i < ringe - 1 else ()) + (((i * m + j, (i + 1) * m + j + 1, i * m + j + 1),) if i else ())]; U = np.array(U); P = np.array(P); X.dazu(P, N, uv(kachel, U[:, 0], U[:, 1]), farbe(1 - U[:, 1], U[:, 0]), I)
# Umrisse: halbe Breite über die Länge
oval = lambda p=0.5: (lambda t: np.sin(PI * min(1, max(0, t)) ** (np.log(0.5) / np.log(p))) ** 0.85)   # breiteste Stelle bei p
stumpf = lambda t: 0.0 if t <= 0 else (0.22 + 0.78 * np.sin(min(1, t * 1.25) * PI / 2)) * (1 if t < 0.8 else np.sqrt(max(0, 1 - ((t - 0.8) / 0.2) ** 2 * 0.80)))
schwert = lambda t: (0.62 + 0.38 * np.sin(min(1, t / 0.4) * PI / 2)) * max(0, 1 - max(0, (t - 0.35) / 0.65) ** 1.7)
def rund(w): return V3(np.cos(w), 0, np.sin(w))
# Feinheit q: 5 PC nah, 3 PC Mitte und Brille nah, 2 Brille Mitte, 1 fern
R = lambda q, *w: w[{5: 0, 3: 1, 2: 2, 1: 3}[q]]
TS = lambda q: R(q, np.linspace(0, 1, 7), (0, 0.32, 0.72, 1), (0, 0.55, 1), (0, 0.5, 1)); TL = lambda q: R(q, np.linspace(0, 1, 9), (0, 0.2, 0.5, 0.8, 1), (0, 0.4, 1), (0, 0.4, 1))
GRUEN, HELLGRUEN, STIEL = lin('#4f9a2c'), lin('#8cc63f'), lin('#5d9a37')
def laub(a, b, tief=0.55): return lambda t, s: misch(a, b, t) * (tief + (1 - tief) * np.clip(np.asarray(t) * 1.8, 0, 1))[..., None]
def stielfarbe(a=STIEL, tief=0.6): return lambda t, s: a * (tief + (1 - tief) * np.clip(np.asarray(t) * 2.2, 0, 1))[..., None]
def stengel(X, q, rng, H, neig, r=0.016, farbe=STIEL):   # gibt Punkt und Richtung am Kopf zurück
    w = rng.uniform(0, 2 * PI); k = rund(w) * neig + HOCH * H; p = bogen(V3(0, -0.02, 0), k, R(q, 9, 5, 3, 2), 0.05 * H, rund(w + 1.7)); rohr(X, p, np.linspace(r, r * 0.62, len(p)), R(q, 6, 3, 3, 0), stielfarbe(farbe)); return p, norm(norm(p[-1] - p[-2]) + 0.55 * rund(w))
def an(p, t): f = t * (len(p) - 1); i = min(len(p) - 2, int(f)); return p[i] + (p[i + 1] - p[i]) * (f - i)
def basis(ax): ax = norm(ax); e = norm(np.cross(ax, V3(0.2, 0.1, 1))); return ax, e, np.cross(ax, e)
# ---------------------------------------------------------------- Blumen
def margerite(X, q, rng, H=1.32):
    p, ax = stengel(X, q, rng, H, 0.14); c = p[-1]; ax, e, f = basis(ax); weiss, creme = lin('#ffffff'), lin('#e9e2c4'); n = R(q, 17, 13, 10, 6)
    for i in range(n):
        w = i / n * 2 * PI + rng.normal(0, 0.05); d = e * np.cos(w) + f * np.sin(w); hebt = rng.uniform(0.10, 0.34); blatt(X, c + d * 0.035, d, ax, 0.235 * rng.uniform(0.92, 1.06), R(q, 0.043, 0.054, 0.066, 0.105), stumpf, hebt, hebt - rng.uniform(0.35, 0.75), 'strahl', lambda t, s: misch(creme * 0.8, weiss, np.asarray(t) * 2.2), R(q, np.linspace(0, 1, 6), (0, 0.5, 1), (0.05, 0.6, 1), (0.1, 1)), R(q, 2, 2, 1, 1), tasse=-0.35 if q > 2 else 0, weich=0.55)
    if q > 1: kuppel(X, c + ax * 0.004, 0.070, 0.042, R(q, 12, 7, 5, 4), R(q, 3, 2, 1, 1), lambda t, s: misch(lin('#e08a12'), lin('#ffd23a'), np.asarray(t) * 1.5), ax=ax)
    else: kuppel(X, c + ax * 0.012, 0.075, 0.03, 4, 1, lambda t, s: np.broadcast_to(lin('#f2b526'), (len(t), 3)), ax=ax)
    if q == 5: kuppel(X, c - ax * 0.002, 0.06, -0.05, 8, 2, lambda t, s: np.broadcast_to(GRUEN * 0.8, (len(t), 3)), 'stiel', ax=ax)
    for i in range(R(q, 5, 3, 2, 1)): t = 0.12 + 0.62 * i / 5; w = i * 2.4 + rng.uniform(0, 1); blatt(X, an(p, t), rund(w), HOCH, 0.20 * (1.2 - 0.6 * t), 0.034, oval(0.55), 0.9, -0.25, 'blatt', laub(GRUEN, HELLGRUEN * 0.9, 0.8), TL(q) if q > 3 else (0, 0.5, 1), 2 if q == 5 else 1, tasse=0.35)
def mohn(X, q, rng, H=1.52, knospe=False):
    if knospe:
        p, ax = stengel(X, q, rng, H * 0.72, 0.10, 0.012); a = p[-1]; w = rng.uniform(0, 6.28); b = a + rund(w) * 0.07 + V3(0, -0.02, 0); z = bogen(a, b, R(q, 4, 3, 2, 2), 0.04, HOCH); rohr(X, z, 0.009, R(q, 5, 3, 3, 0), stielfarbe()); kugel(X, b - HOCH * 0.045, 0.036, R(q, 8, 5, 4, 3), R(q, 6, 4, 3, 2), lambda t, s: misch(lin('#c8301a'), GRUEN, np.asarray(t) * 2.5), 'stiel', 1.5); return
    p, ax = stengel(X, q, rng, H, 0.12, 0.014); c = p[-1]; ax, e, f = basis(ax); rot, tief, schwarz = lin('#ff3d1c'), lin('#c81a10'), lin('#2a1030'); w0 = rng.uniform(0, 6)
    for k in range(2):   # zwei äußere und zwei innere Blätter, weit überlappend
        for i in range(R(q, 2, 2, 2, 2)):
            w = w0 + i * PI + k * PI / 2; d = e * np.cos(w) + f * np.sin(w); l = 0.235 if k == 0 else 0.215; a = 0.42 + 0.22 * k + rng.uniform(-0.05, 0.05)
            blatt(X, c + d * 0.012 + ax * 0.004 * k, d, ax, l, 0.185, lambda t: 0 if t <= 0 and q < 5 else 0.12 + 0.88 * np.sin(min(1, t * 1.12) * PI / 2) ** 0.8 * (1 if t < 0.85 else 1 - 1.6 * (t - 0.85)), a, a - 0.85, 'mohn', lambda t, s: np.where((np.asarray(t) < 0.27)[..., None], schwarz, misch(tief, rot, np.asarray(t) * 1.4)) if q > 2 else misch(tief * 0.6, rot, np.asarray(t) * 2.0), R(q, (0, 0.14, 0.26, 0.28, 0.5, 0.72, 0.88, 1), (0, 0.27, 0.6, 1), (0, 0.6, 1), (0, 0.62, 1)), R(q, 6, 4, 2, 1), tasse=0.42, welle=R(q, 0.13, 0.05, 0, 0), phase=rng.uniform(0, 6), weich=0.4)
    if q > 1: kuppel(X, c + ax * 0.055, 0.036, 0.014, R(q, 10, 6, 4, 3), R(q, 2, 1, 1, 1), lambda t, s: misch(lin('#3d5a34'), lin('#b9c98a'), t), ax=ax); rohr(X, [c, c + ax * 0.03, c + ax * 0.056], [0.012, 0.030, 0.036], R(q, 8, 5, 3, 0), lambda t, s: np.broadcast_to(lin('#6f8f4c'), (len(t), 3)))
    if q > 2:
        for i in range(R(q, 22, 9, 0, 0)):
            w = i * 2.39996; d = e * np.cos(w) + f * np.sin(w); l = rng.uniform(0.045, 0.075); blatt(X, c + d * 0.018, d, ax, l, R(q, 0.007, 0.011, 0, 0), lambda t: 0.35 + 0.65 * (t > 0.7), 1.15, 0.55, 'stiel', lambda t, s: misch(schwarz * 1.2, lin('#4a2a58'), t), (0, 0.72, 1) if q == 5 else (0, 1), 1, weich=0.6)
    for i in range(R(q, 4, 3, 2, 1)):
        t = 0.06 + 0.40 * i / 4; w = i * 2.4 + rng.uniform(0, 1); o = an(p, t); d = rund(w); l = 0.30 * (1.15 - 0.7 * t); blatt(X, o, d, HOCH, l, 0.05, lambda u: oval(0.45)(u) * (1 if q < 5 else 0.72 + 0.28 * abs(np.sin(u * 14))), 1.0, -0.35, 'blatt', laub(lin('#4c8f3a'), lin('#86bb52'), 0.8), np.linspace(0, 1, 14) if q == 5 else TL(q), 2 if q > 2 else 1, tasse=0.3)
def flachs(X, q, rng, H=1.32):
    p, ax = stengel(X, q, rng, H, 0.13, 0.011, lin('#6aa04a')); koepfe = [(p[-1], ax, 1.0)]
    if q > 1: a = an(p, 0.74); w = rng.uniform(0, 6); b = a + rund(w) * 0.16 + HOCH * 0.17; rohr(X, bogen(a, b, R(q, 5, 3, 2, 2), 0.03, rund(w)), 0.008, R(q, 5, 3, 3, 0), stielfarbe(lin('#6aa04a'), 1)); koepfe.append((b, norm(HOCH + rund(w) * 0.7), 0.74))
    blau, tief = lin('#5f8dff'), lin('#2b45c8')
    for c, ax, g in koepfe:
        ax, e, f = basis(ax); w0 = rng.uniform(0, 6)
        for i in range(5): w = w0 + i * 2 * PI / 5; d = e * np.cos(w) + f * np.sin(w); blatt(X, c + d * 0.006, d, ax, 0.185 * g, 0.098 * g, lambda t: 0 if t <= 0 else (0.14 + 0.86 * np.sin(min(1, t * 1.15) * PI / 2)) * (1 if t < 0.82 else np.sqrt(max(0, 1 - ((t - 0.82) / 0.18) ** 2 * 0.72))), 0.55, -0.30, 'rund', lambda t, s: np.where((np.asarray(t) < 0.10)[..., None], lin('#f4f0c0'), misch(tief, blau, np.asarray(t) * 1.6)), R(q, (0, 0.09, 0.12, 0.35, 0.6, 0.82, 0.94, 1), (0, 0.45, 0.85, 1), (0, 0.6, 1), (0, 0.7, 1)), R(q, 4, 2, 2, 1), tasse=0.20, welle=0.05 if q > 2 else 0, weich=0.5)
        if q > 1: kuppel(X, c + ax * 0.01, 0.020 * g, 0.03 * g, R(q, 7, 4, 3, 3), R(q, 2, 1, 1, 1), lambda t, s: np.broadcast_to(lin('#ffe27a'), (len(t), 3)), ax=ax)
    for i in range(R(q, 12, 7, 4, 1)): t = 0.10 + 0.72 * i / R(q, 12, 7, 4, 1); w = i * 2.39996; blatt(X, an(p, t), rund(w), HOCH, 0.15 * (1.2 - 0.5 * t), 0.013, oval(0.45), 1.05, 0.25, 'halm', laub(lin('#5a9a48'), lin('#93c56a'), 0.9), (0, 0.45, 1), 1)
def zierlauch(X, q, rng, H=1.44):
    p, ax = stengel(X, q, rng, H - 0.02, 0.05, 0.022, lin('#6b9a45')); c = p[-1] + HOCH * 0.12; r = 0.235; lila, hell, tief = lin('#9a4fe0'), lin('#d29bff'), lin('#3a1470'); n = R(q, 92, 40, 24, 0); kugel(X, c, r * R(q, 0.74, 0.80, 0.86, 1.04), R(q, 14, 9, 7, 6), R(q, 10, 7, 5, 4), lambda t, s: misch(tief * 1.6, lila * R(q, 0.80, 0.85, 0.95, 2.1), np.asarray(t) * 1.15 + (0.35 if q == 1 else 0)), 'mitte')
    for i in range(n):   # Sternblüten rundum
        y = 1 - 2 * (i + 0.5) / n; w = i * 2.39996; o = V3(np.sqrt(1 - y * y) * np.cos(w), y, np.sqrt(1 - y * y) * np.sin(w)); a, e, f = basis(o + rng.normal(0, 0.12, 3)); m = c + o * r * rng.uniform(0.93, 1.05); z = R(q, 6, 5, 4, 4); h = rng.uniform(0.75, 1.15) * (0.70 + 0.30 * (y + 1) / 2)
        if q == 5: rohr(X, [c + o * r * 0.55, m], 0.0045, 3, lambda t, s: np.broadcast_to(lin('#7f9a4a') * 0.8, (len(t), 3)))
        for j in range(z): u = j / z * 2 * PI + i; d = e * np.cos(u) + f * np.sin(u); blatt(X, m, d, a, R(q, 0.070, 0.092, 0.115, 0.1), R(q, 0.0175, 0.027, 0.040, 0.05), oval(0.42), 0.55, -0.25, 'strahl', lambda t, s: misch(lila, hell, np.asarray(t) * 1.2) * h, R(q, (0, 0.4, 0.75, 1), (0, 0.42, 1), (0, 0.42, 1), (0, 1)), 1, weich=0.35)
        if q == 5: kuppel(X, m + a * 0.004, 0.011, 0.012, 4, 1, lambda t, s: np.broadcast_to(lin('#e9d27a'), (len(t), 3)), ax=a)
    for i in range(R(q, 5, 4, 3, 2)): w = i * 2 * PI / 5 + rng.uniform(-0.3, 0.3); blatt(X, V3(0, 0.02, 0), rund(w), HOCH, rng.uniform(0.62, 0.82), 0.062, schwert, 1.22, -0.55, 'halm', laub(lin('#4c8f3e'), lin('#93c65c')), TL(q), 2 if q > 2 else 1, tasse=0.5, dreh=rng.uniform(-0.5, 0.5))
def kerze(X, q, rng, H=2.15):   # Königskerze: Glockenblüten in Schrauben, oben Knospen
    p, ax = stengel(X, q, rng, H, 0.06, 0.024, lin('#7aa04a')); gelb, orange, zart = lin('#ffcf2e'), lin('#e8901a'), lin('#c9d65a'); n = R(q, 46, 26, 16, 0); u0 = 0.46
    if q == 1: z = np.array([an(p, t) for t in (u0, 0.62, 0.86, 1.0)]); z = np.array([an(p, t) for t in (u0, 0.55, 0.78, 1.0)]); rohr(X, z, [0.06, 0.105, 0.060, 0.012], 4, lambda t, s: misch(gelb * 1.5, zart * 1.2, (np.asarray(t) - 0.75) * 4), 'mitte')
    for i in range(n):
        t = u0 + (0.985 - u0) * (i / n) ** 0.92; w = i * 2.39996; o = an(p, t); g = np.clip(1.15 - 1.0 * (t - u0) / (1 - u0), 0.22, 1) * rng.uniform(0.9, 1.1); d = rund(w); zu = (t - u0) / (1 - u0); m = o + d * 0.012; C = misch(gelb, zart, np.clip((zu - 0.72) * 4, 0, 1)); D = misch(orange, zart * 0.7, np.clip((zu - 0.72) * 4, 0, 1)); L = 0.135 * g; a0 = 0.35 - 0.75 * (1 - zu)
        ach = d * np.cos(a0) + HOCH * np.sin(a0); _, e, f = basis(ach)
        if q == 5:   # Glocke mit fünf Zipfeln
            for j in range(5): u = j / 5 * 2 * PI; k = e * np.cos(u) + f * np.sin(u); blatt(X, m + k * 0.010 * g, ach, k, L, 0.036 * g, lambda t: 0.45 + 0.55 * min(1, t * 1.6) if t < 0.72 else (1 - (t - 0.72) / 0.28) ** 0.6, 0.30, 1.05 * (1 - 0.8 * zu), 'glocke', lambda t, s: misch(D, C, np.asarray(t) * 1.4), (0, 0.35, 0.72, 0.9, 1), 1, weich=0.35)
        else:
            for j in range(R(q, 5, 3, 2, 0)): u = j / R(q, 5, 3, 2, 1) * 2 * PI + 0.5; k = e * np.cos(u) + f * np.sin(u); blatt(X, m, ach, k, L * 1.08, R(q, 0, 0.052, 0.066, 0) * g, lambda t: 0.35 if t <= 0 else (1.0 if t < 0.9 else 0), 0.42, 0.9 * (1 - 0.8 * zu), 'glocke', lambda t, s: misch(D, C, np.asarray(t) * 1.5), (0, 0.66, 1), 1, weich=0.35)
        if q == 5 and i % 3 == 0: blatt(X, o, d, HOCH, 0.07 * g + 0.03, 0.012, oval(0.4), 0.2, -0.6, 'halm', laub(GRUEN, HELLGRUEN, 0.9), (0, 0.5, 1), 1)
    for i in range(R(q, 9, 6, 4, 3)): t = 0.02 + 0.40 * i / 9 * R(q, 1, 1.5, 2.2, 3); w = i * 2.39996 + 0.4; g = 1.15 - 1.3 * t; blatt(X, an(p, t), rund(w), HOCH, 0.52 * g, 0.105 * g, oval(0.5), 0.95, -0.55, 'blatt', laub(lin('#55963c'), lin('#9ccb5e'), 0.7), TL(q), 2 if q > 2 else 1, tasse=0.32, welle=0.05 if q > 2 else 0)
def bodenblume(X, q, rng, zahl):   # niedriges Polster mit runden Blättern und roten Blüten
    rot, rosa, gelb = lin('#f02238'), lin('#ff6a5a'), lin('#ffd84a'); n = R(q, 44, 26, 16, 9)
    for i in range(n): r = 0.46 * np.sqrt((i + 0.4) / n); w = i * 2.39996 + rng.normal(0, 0.15); h = 0.12 - 0.09 * (r / 0.46) ** 2 + rng.uniform(-0.01, 0.02); d = rund(w); a = d * r * 0.72 + HOCH * h; q > 2 and rohr(X, [d * r * 0.25, a], 0.006, R(q, 3, 0, 0, 0), stielfarbe(GRUEN, 0.5)); blatt(X, a, d, HOCH, R(q, 0.155, 0.185, 0.215, 0.30) * rng.uniform(0.85, 1.15), R(q, 0.066, 0.080, 0.095, 0.13), oval(0.55), 0.45, -0.55, 'blatt', laub(lin('#3f8a2c'), lin('#7dbb3f'), 0.75), TL(q) if q > 3 else (0, 0.5, 1), 2 if q > 2 else 1, tasse=0.30, weich=0.6)
    for i in range(zahl if q > 1 else zahl // 2 + 1):
        r = 0.36 * np.sqrt((i + 0.3) / zahl); w = i * 2.39996 + 1; c = rund(w) * r + HOCH * (0.225 - 0.12 * (r / 0.4) ** 2 + rng.uniform(-0.01, 0.015)); ax, e, f = basis(HOCH + rund(w) * r * 1.4); g = rng.uniform(0.88, 1.1)
        if q == 5: rohr(X, [c - HOCH * 0.13, c], 0.006, 3, stielfarbe(GRUEN, 0.7))
        for j in range(R(q, 6, 5, 5, 4)): u = j / R(q, 6, 5, 5, 4) * 2 * PI + i; d = e * np.cos(u) + f * np.sin(u); blatt(X, c + d * 0.008, d, ax, 0.092 * g, R(q, 0.042, 0.050, 0.052, 0.07), oval(0.62), 0.45, -0.35, 'rund', lambda t, s: np.where((np.asarray(t) < 0.16)[..., None], gelb, misch(rot * 0.75, rosa, np.asarray(t) * 0.9)) if q == 5 else misch(rot * 0.8, rosa, np.asarray(t) * 0.8), R(q, (0, 0.15, 0.18, 0.45, 0.75, 1), (0, 0.55, 1), (0, 0.6, 1), (0, 0.6, 1)), 2 if q == 5 else 1, tasse=0.3 if q == 5 else 0, weich=0.6)
        if q > 1: kuppel(X, c + ax * 0.006, 0.020, 0.014, R(q, 7, 4, 3, 3), 1, lambda t, s: np.broadcast_to(gelb, (len(t), 3)), ax=ax)
def klee(X, q, rng, stiele, H):
    tief, hell, rosa, weiss = lin('#3f8f33'), lin('#7cc04a'), lin('#e0589c'), lin('#ffe3f0')
    for k in range(stiele):
        fuss = rund(k * 2.1 + 0.4) * rng.uniform(0.05, 0.16); h = H * rng.uniform(0.80, 1.0); w = rng.uniform(0, 6); p = bogen(fuss - HOCH * 0.02, fuss * 1.4 + rund(w) * 0.12 + HOCH * h, R(q, 8, 4, 3, 2), 0.04, rund(w + 1)); rohr(X, p, np.linspace(0.013, 0.008, len(p)), R(q, 5, 3, 3, 0), stielfarbe(lin('#5f9a45')))
        for i in range(R(q, 5, 4, 3, 2)):
            t = 0.22 + 0.62 * i / R(q, 5, 4, 3, 2); v = i * 2.4 + k; a = an(p, t); d = rund(v); m = a + d * 0.12 + HOCH * 0.07; q > 2 and rohr(X, [a, m], 0.0055, R(q, 3, 0, 0, 0), stielfarbe(lin('#6fa850'), 1)); ax, e, f = basis(HOCH + d * 0.35)
            for j in range(3): u = j / 3 * 2 * PI + v; o = e * np.cos(u) + f * np.sin(u); blatt(X, m, o, ax, 0.150 * (1.15 - 0.4 * t), 0.072 * (1.15 - 0.4 * t), oval(0.58), 0.25, -0.25, 'klee', laub(tief, hell, 0.85), R(q, np.linspace(0, 1, 7), (0, 0.35, 0.75, 1), (0, 0.58, 1), (0, 0.58, 1)), 2 if q > 2 else 1, tasse=0.25, weich=0.6)
        c = p[-1]; r = 0.066   # Kugelblüte aus schmalen Röhrchen
        kugel(X, c + HOCH * 0.03, r * R(q, 0.62, 0.8, 0.95, 1.05), R(q, 8, 6, 5, 4), R(q, 6, 4, 3, 3), lambda t, s: misch(rosa * 0.8, rosa * 1.1, t), 'mitte', 0.95)
        for i in range(R(q, 42, 14, 0, 0)): n = R(q, 42, 14, 1, 1); y = 1 - 1.75 * (i + 0.5) / n; v = i * 2.39996; o = V3(np.sqrt(max(0, 1 - y * y)) * np.cos(v), y, np.sqrt(max(0, 1 - y * y)) * np.sin(v)); blatt(X, c + HOCH * 0.03 + o * r * 0.5, norm(o + HOCH * 0.25), norm(np.cross(o + V3(0.01, 0, 0.02), np.cross(HOCH, o + V3(0.01, 0, 0.02)))) if abs(y) < 0.98 else V3(1, 0, 0), r * 0.75, R(q, 0.0125, 0.022, 0, 0), oval(0.55), 0.1, 0.4, 'strahl', lambda t, s: misch(rosa, weiss, np.asarray(t) * 0.8), (0, 0.55, 1), 1, weich=0.35)
def rosette(X, q, rng, fuss, zahl, L, B, a, b, c, auf=(1.35, 0.45), fall=1.15, boden=0.5):   # Schwertblätter im Kranz: innen steil, außen überhängend
    n = max(3, int(round(zahl * R(q, 1, 0.8, 0.62, 0.42))))
    for i in range(n):
        u = i / max(1, n - 1); w = i * 2.39996; h = auf[0] + (auf[1] - auf[0]) * u; l = L * (0.72 + 0.38 * u) * rng.uniform(0.92, 1.08); d = rund(w); F = lambda t, s, u=u: misch(misch(c, a, np.asarray(t) * 1.6 + u * 0.75), b, np.clip((np.asarray(t) - 0.45) * 1.7, 0, 1)) * (boden + (1 - boden) * np.clip(np.asarray(t) * 2 + 0.3 * u, 0, 1))[..., None]
        blatt(X, fuss + d * 0.03 + HOCH * 0.02 * (1 - u), d, HOCH, l, B * R(q, 1, 1.12, 1.3, 1.6), schwert, h, h - fall * (0.35 + 0.65 * u), 'halm', F, TL(q), R(q, 4, 2, 2, 1), tasse=0.55, welle=0.03 if q == 5 else 0, weich=0.35, dreh=rng.uniform(-0.25, 0.25))
def blattbusch(X, q, rng, zahl, H, rad, l, b, a, c, stiel, kachel='blatt', neig=(0.35, -0.75), form=0.5):   # Stiele von der Mitte, je ein großes Blatt
    n = max(4, int(round(zahl * R(q, 1, 0.85, 0.65, 0.5))))
    for i in range(n):
        u = np.sqrt((i + 0.35) / n); w = i * 2.39996; d = rund(w); h = H * (1 - 0.52 * u ** 2) * rng.uniform(0.9, 1.05); k = d * rad * u * 0.62 + HOCH * h; p = bogen(d * 0.03, k, R(q, 6, 3, 2, 2), 0.10 * u, HOCH); rohr(X, p, np.linspace(0.014, 0.008, len(p)), R(q, 5, 3, 0, 0), stielfarbe(misch(stiel, a, 0.45), 0.6)); g = (0.85 + 0.3 * u) * rng.uniform(0.9, 1.1) * R(q, 1, 1.05, 1.18, 1.35); hl = rng.uniform(0.85, 1.12)
        blatt(X, k, d, HOCH, l * g, b * g, oval(form), neig[0] * (1.4 - u), neig[1], kachel, lambda t, s: misch(a, c, np.asarray(t) * 0.9 + 0.1) * hl * (0.72 + 0.28 * (1 - u * 0.5)), TL(q), R(q, 4, 2, 2, 1), tasse=0.28, welle=0.05 if q > 2 else 0, phase=i, weich=0.5)
def farn(X, q, rng, a, c, zahl=11):   # Wedel mit Fiederpaaren
    n = R(q, zahl, zahl - 2, zahl - 3, 7)
    for i in range(n):
        w = i * 2.39996 if q > 1 else i * 2 * PI / n; d = rund(w); u = (i + 0.5) / n; L = rng.uniform(0.92, 1.08) * (0.72 + 0.34 * u); w0 = 1.15 - 0.45 * u; S_ = np.cross(d, HOCH); m = 40; t = np.linspace(0, 1, m + 1); wi = w0 - 1.35 * t ** 1.1; sch = (np.cos(wi)[:, None] * d + np.sin(wi)[:, None] * HOCH) * L / m; z = np.concatenate([[np.zeros(3)], np.cumsum(sch[1:], 0)]); hl = rng.uniform(0.85, 1.1)
        if q <= 2: blatt(X, V3(0, 0, 0), d, HOCH, L, 0.165, lambda t: 0.25 + 0.75 * np.sin(PI * min(1, t + 0.18) ** 1.1) ** 0.8 if t < 0.99 else 0, w0, w0 - 1.35, 'fieder', lambda t, s: misch(a * 0.6, c, np.asarray(t) * 1.3) * hl * (0.75 if q == 2 else 0.9), (0, 0.3, 0.65, 1) if q == 2 else (0, 0.45, 1), 2, tasse=-0.35, weich=0.55)
        if q > 1:
            if q > 2: rohr(X, z[np.linspace(0, m, R(q, 9, 5, 0, 0)).astype(int)], np.linspace(0.011, 0.004, R(q, 9, 5, 1, 1)), R(q, 4, 0, 0, 0), lambda t, s: misch(lin('#6b5a2a'), c * 0.9, np.asarray(t) * 1.5))
            paare = R(q, 17, 11, 6, 0)
            for k in range(paare):
                f = 0.10 + 0.88 * k / paare; j = int(f * m); r = norm(sch[j]); h = norm(np.cross(S_, r)); h = h if h[1] > 0 else -h; b = 0.215 * np.sin(PI * min(1, f * 0.86 + 0.16)) ** 0.75 * (0.75 + 0.25 * u); 
                for v in (-1, 1): blatt(X, z[j], norm(S_ * v + r * 0.42), h, b * R(q, 1, 1.05, 1.15, 1), R(q, 0.030, 0.044, 0.075, 0) * (0.6 + 0.5 * b / 0.215), (lambda t: oval(0.34)(t) * (0.80 + 0.20 * abs(np.sin(t * 16)))) if q == 5 else oval(0.36), 0.10, -0.50, 'fieder', lambda t, s: misch(a, c, np.asarray(t) * 0.8 + f * 0.4) * hl * (0.60 + 0.40 * min(1, f * 2.2)), (0, 0.16, 0.36, 0.7, 1) if q == 5 else (0, 0.36, 1), 2 if q == 5 else 1, tasse=0.25 if q == 5 else 0, weich=0.5)
def pusteblumen(X, q, rng):   # fünf Schirmchenkugeln und eine gelbe Blüte, Köpfe an den Stellen der alten (dort starten die fliegenden Schirmchen)
    K_ = [(-0.23, 0.46, 0.09, -0.19, 0.09), (-0.17, 0.34, -0.21, -0.15, -0.21), (-0.01, 0.52, 0.0, 0.01, 0.0), (0.08, 0.60, -0.27, 0.11, -0.25), (0.22, 0.42, 0.11, 0.25, 0.12), (0.31, 0.50, -0.14, 0.35, -0.13)]; weiss = lin('#ffffff'); braun = lin('#7a5a3a')
    for k, (x, h, z, tx, tz) in enumerate(K_):
        p = bogen(V3(x, -0.02, z), V3(tx, h, tz), R(q, 8, 4, 3, 2), 0.02, rund(k * 2.0)); rohr(X, p, np.linspace(0.011, 0.008, len(p)), R(q, 6, 3, 3, 0), stielfarbe(misch(lin('#8fae5a'), lin('#b5865a'), 0.35))); c = p[-1]
        if k == 1:   # Löwenzahnblüte: viele schmale Zungen in drei Kränzen
            for ring in range(R(q, 4, 3, 2, 1)):
                n = R(q, 20, 13, 9, 7) - ring * 2
                for i in range(n): w = i / n * 2 * PI + ring * 0.7; d = rund(w); a = 0.05 + 0.36 * ring; blatt(X, c + d * 0.006 + HOCH * 0.006 * ring, d, HOCH, 0.072 - 0.010 * ring, R(q, 0.0085, 0.012, 0.018, 0.03), lambda t: 0.55 + 0.45 * t if t < 0.9 else 0.8, a, a - 0.25, 'strahl', lambda t, s: misch(lin('#f0a010'), lin('#ffe13a'), np.asarray(t) * 1.6), (0, 1) if q < 5 else (0, 0.5, 1), 1, weich=0.6)
            kuppel(X, c - HOCH * 0.012, 0.016, -0.02, R(q, 6, 4, 3, 3), 1, lambda t, s: np.broadcast_to(GRUEN, (len(t), 3)), 'stiel'); continue
        r = 0.078; m = c + HOCH * 0.004; kugel(X, m, 0.013, R(q, 7, 5, 4, 3), R(q, 5, 3, 2, 2), lambda t, s: np.broadcast_to(braun, (len(t), 3)), 'mitte'); n = R(q, 62, 26, 14, 0)
        if q == 1: kugel(X, m, r * 0.95, 6, 4, lambda t, s: np.broadcast_to(lin('#eef0e6') * 1.3, (len(t), 3)), 'strahl')
        for i in range(n):   # Schirmchen: Stielchen und ein Stern aus feinen Haaren
            y = 1 - 1.86 * (i + 0.5) / n; w = i * 2.39996; o = V3(np.sqrt(max(0, 1 - y * y)) * np.cos(w), y, np.sqrt(max(0, 1 - y * y)) * np.sin(w)); a, e, f = basis(o); g = m + o * r * rng.uniform(0.94, 1.04)
            if q > 2: blatt(X, m + o * 0.012, o, e, np.linalg.norm(g - m) - 0.012, R(q, 0.0009, 0.0016, 0, 0), lambda t: 1, 0, 0, 'stiel', lambda t, s: misch(braun, weiss, np.asarray(t) * 1.5), (0, 1), 1, weich=0.5)
            z_ = R(q, 9, 6, 5, 0)
            for j in range(z_): u = j / z_ * 2 * PI + i; d = e * np.cos(u) + f * np.sin(u); blatt(X, g, d, a, R(q, 0.030, 0.038, 0.048, 0), R(q, 0.0016, 0.0038, 0.0085, 0), lambda t: 0.5 + 0.5 * t if t < 1 else (0.35 if q == 5 else 1), 0.42, 0.25, 'strahl', lambda t, s: np.broadcast_to(weiss * 1.05, (len(t), 3)), (0, 1), 1, weich=0.7)
    for i in range(R(q, 11, 8, 6, 4)): w = i * 2.39996; d = rund(w); L = rng.uniform(0.20, 0.30); blatt(X, V3(0.04, 0.0, -0.05) + d * 0.02, d, HOCH, L, 0.034, (lambda t: oval(0.62)(t) * (0.55 + 0.45 * abs(np.sin(t * 13)))) if q == 5 else oval(0.62), rng.uniform(0.5, 0.95), -0.35, 'blatt', laub(lin('#3f8a2c'), lin('#86bf48'), 0.75), np.linspace(0, 1, 14) if q == 5 else TL(q) if q > 2 else (0, 0.55, 1), 2 if q > 2 else 1, tasse=0.3)
def lavendel(X, q, rng):
    lila, hell, tief, grau = lin('#7a58e8'), lin('#b79aff'), lin('#4630a8'), lin('#8fae7c'); n = R(q, 28, 19, 14, 9)
    for i in range(n):
        u = np.sqrt((i + 0.4) / n); w = i * 2.39996; d = rund(w); h = rng.uniform(0.62, 0.80) * (1 - 0.20 * u * u); p = bogen(d * 0.10 * u, d * (0.10 + 0.44 * u) + HOCH * h, R(q, 7, 4, 3, 2), 0.09 * u, norm(HOCH * 0.4 - d)); rohr(X, p, np.linspace(0.0062, 0.0042, len(p)), R(q, 4, 3, 0, 0), stielfarbe(grau, 0.5)); t0 = 0.62; kr = R(q, 10, 7, 5, 0)
        if q > 1: z = np.array([an(p, t) for t in ((t0, 0.75, 0.9, 1.0) if q == 5 else (t0, 0.8, 1.0))]); rohr(X, z, [0.010, 0.016, 0.012, 0.003] if q == 5 else [0.012, 0.018, 0.003], R(q, 5, 3, 3, 0), lambda t, s: misch(lila * 1.1, hell * 1.1, t), 'stiel')
        if q == 1: z = np.array([an(p, t) for t in (t0, 0.8, 1.0)]); rohr(X, z, [0.018, 0.028, 0.006], 3, lambda t, s: misch(lila * 1.7, hell * 1.7, t), 'mitte')
        for k in range(kr):
            f = k / (kr - 1); o = an(p, t0 + (1 - t0) * f * 0.98); g = (1.0 - 0.45 * f ** 2) * (0.7 if k == 0 else 1); z_ = R(q, 6, 4, 3, 0); hl = rng.uniform(0.85, 1.12)
            for j in range(z_): v = j / z_ * 2 * PI + k * 0.6; e = rund(v); blatt(X, o, e, HOCH, R(q, 0.040, 0.050, 0.064, 0) * g, R(q, 0.0155, 0.023, 0.034, 0) * g, oval(0.6), 0.95, 0.45, 'glocke', lambda t, s: misch(tief if k == 0 else lila, hell, np.asarray(t) * 1.1) * hl, R(q, (0, 0.35, 0.7, 1), (0, 0.6, 1), (0, 0.6, 1), (0, 1)), 1, weich=0.4)
    for i in range(R(q, 30, 18, 12, 7)): w = i * 2.39996 + 1; d = rund(w); L = rng.uniform(0.20, 0.36); blatt(X, d * rng.uniform(0.02, 0.16), d, HOCH, L, R(q, 0.011, 0.015, 0.022, 0.035), oval(0.4), rng.uniform(0.7, 1.35), 0.2, 'halm', laub(lin('#5d8a5a'), lin('#a9c694'), 0.7), TL(q) if q > 3 else (0, 0.45, 1), 1)
# ---------------------------------------------------------------- Bausteine
def einzeln(fn, **k): return lambda X, q, rng: fn(X, q, rng, **k)
def gruppe(fn, zahl, rad, sonder=None):   # mehrere Einzelne, verschieden hoch, die inneren höher
    def bau(X, q, rng):
        saat = rng.integers(1 << 30, size=zahl)
        for i in range(zahl):
            rng = np.random.default_rng(saat[i]); Y = Netz(); r = rad * np.sqrt((i + 0.25) / zahl); w = i * 2.39996 + 0.5; dr, gr, he = rng.uniform(0, 6), rng.uniform(0.86, 1.04), rng.uniform(0.92, 1.06); (sonder if sonder and i % 4 == 3 else fn)(Y, q, rng); X.setze(Y.fertig(), rund(w) * r + HOCH * 0, dr, gr * (1.02 - 0.18 * r / rad), he)
    return bau
def turm(stufen, zahl, L, B, a, b, c, H, stiel=None):   # Blattkränze übereinander
    def bau(X, q, rng):
        oben = H - L * 0.62 * 0.95
        if stufen > 1: p = bogen(V3(0, 0, 0), V3(0.02, oben + 0.03, 0.0), R(q, 8, 4, 3, 2), 0.0); rohr(X, p, np.linspace(0.030, 0.012, len(p)), R(q, 6, 4, 3, 0), stielfarbe(c * 0.8 if stiel is None else stiel, 0.8))
        for k in range(stufen): g = 1 - 0.34 * k / max(1, stufen - 1) if stufen > 1 else 1; z = k / max(1, stufen - 1); rosette(X, q, rng, V3(0.02 * z, oben * z ** 0.94 if stufen > 1 else 0, 0), zahl, L * g, B * g, a, b, c, (1.45, 0.50 if k == 0 else 0.72), 1.2, 0.5 if k == 0 else 0.72)
    return bau
gg = lin
W = {
 'Star': einzeln(margerite), 'StarGroup': gruppe(margerite, 6, 0.52), 'Poppy': einzeln(mohn), 'PoppyGroup': gruppe(mohn, 7, 0.52, einzeln(mohn, knospe=True)), 'Flax': einzeln(flachs), 'FlaxGroup': gruppe(flachs, 6, 0.50),
 'Flower_2_Single': einzeln(zierlauch), 'Flower_2_Group': gruppe(zierlauch, 3, 0.36), 'Flower_4_Single': einzeln(kerze), 'Flower_4_Group': gruppe(kerze, 3, 0.36),
 'Flower_6': einzeln(bodenblume, zahl=8), 'Flower_6_2': einzeln(bodenblume, zahl=12), 'Clover_1': einzeln(klee, stiele=3, H=1.08), 'Clover_2': einzeln(klee, stiele=4, H=1.18),
 'Plant_1': turm(1, 16, 0.80, 0.066, gg('#c9d23c'), gg('#f0d860'), gg('#e8761c'), 0.8), 'Plant_1_Big': turm(3, 13, 0.86, 0.070, gg('#b9cc3a'), gg('#f2dc62'), gg('#e8761c'), 2.0),
 'Plant_6': turm(1, 15, 0.66, 0.050, gg('#f0481c'), gg('#ffa53c'), gg('#b01818'), 0.75), 'Plant_2': turm(5, 9, 0.40, 0.046, gg('#2f7ff0'), gg('#86c8ff'), gg('#1b3cb0'), 1.55),
 'Plant_3': lambda X, q, rng: blattbusch(X, q, rng, 26, 0.52, 0.72, 0.21, 0.086, gg('#d9701c'), gg('#ffc04a'), gg('#8a4a24')), 'Plant_5': lambda X, q, rng: blattbusch(X, q, rng, 18, 0.98, 0.62, 0.42, 0.125, gg('#2f8a2e'), gg('#79c04a'), gg('#4f8a36'), neig=(0.30, -1.15), form=0.42),
 'Plant_7_Big': lambda X, q, rng: blattbusch(X, q, rng, 30, 0.215, 0.60, 0.19, 0.078, gg('#7a35d0'), gg('#c48aff'), gg('#5a2a86')), 'Fern': lambda X, q, rng: farn(X, q, rng, gg('#2f8f2a'), gg('#8ed04a')), 'Fern_2': lambda X, q, rng: farn(X, q, rng, gg('#a8a21c'), gg('#e8e04a'), 10),
 'Pusteblumen': pusteblumen, 'Lavendel': lavendel}
def schreibe(ziel, B):
    J = {'asset': {'version': '2.0', 'generator': 'blumenwerk'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'materials': [{'name': 'BL_Grass_Blumen', 'doubleSided': True, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.85, 'baseColorFactor': [STARK] * 3 + [1], 'baseColorTexture': {'index': 0}}}], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}], 'samplers': [{}], 'extensionsUsed': ['EXT_texture_webp']}; blob = b''
    def acc(A, typ, ziel=34962, grenzen=False, normiert=False):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': A.nbytes, 'target': ziel}); a = {'bufferView': len(J['bufferViews']) - 1, 'componentType': {np.dtype('float32'): 5126, np.dtype('uint16'): 5123}[A.dtype], 'count': len(A), 'type': typ}
        if grenzen: a['min'], a['max'] = A.min(0).tolist(), A.max(0).tolist()
        if normiert: a['normalized'] = True
        blob += A.tobytes(); J['accessors'].append(a); return len(J['accessors']) - 1
    for n, (P, N, U, C, I) in B.items():
        C = C / STARK * 1.25; C = np.concatenate([np.clip(C, 0, 1), np.ones((len(C), 1))], 1); pr = {'attributes': {'POSITION': acc(P.astype(np.float32), 'VEC3', grenzen=True), 'NORMAL': acc(N.astype(np.float32), 'VEC3'), 'TEXCOORD_0': acc(U.astype(np.float32), 'VEC2'), 'COLOR_0': acc((C * 65535).round().astype(np.uint16), 'VEC4', normiert=True)}, 'indices': acc(I.ravel().astype(np.uint16), 'SCALAR', 34963), 'material': 0}
        assert len(P) < 65536; J['meshes'].append({'primitives': [pr]}); J['nodes'].append({'name': n, 'mesh': len(J['meshes']) - 1}); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    b = open(ORD + ('/blumen_mobil.webp' if MOBIL else '/blumen.webp'), 'rb').read(); blob += b'\0' * (-len(blob) % 4); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b)}); blob += b; J['images'] = [{'name': 'BL_farbe', 'bufferView': len(J['bufferViews']) - 1, 'mimeType': 'image/webp'}]
    blob += b'\0' * (-len(blob) % 4); J['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(J).encode(); js += b' ' * (-len(js) % 4); open(ziel, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(js) + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\0' + blob)
if __name__ == '__main__':
    B = {}; NUR = os.environ.get('NUR')
    for n, fn in W.items():
        if NUR and n not in NUR.split(','): continue
        z = []
        for st, q in (('', 3 if MOBIL else 5), ('_mittel', 2 if MOBIL else 3), ('_fern', 1)):
            X = Netz(); fn(X, q, np.random.default_rng(zlib.crc32(n.encode()))); F = X.fertig(); B['BL_' + n + st] = F; z.append(len(F[4]))
        P = B['BL_' + n][0]; print(f"{n:16}", z, P.min(0).round(2).tolist(), P.max(0).round(2).tolist(), 'Farbe max %.2f' % (B['BL_' + n][3].max() / STARK * 1.25))
    schreibe(ZIEL, B); print(ZIEL, os.path.getsize(ZIEL) >> 10, 'KB')
