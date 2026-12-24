# Teppiche des Schlosses („TP“): Muster aus muster.js weben (Knoten, Farbbänder, Relief), auf ein Bild packen und die Netze bauen.
#   node zeichne.cjs <Ordner> 700 && python3 weben.py <Ordner> <Ziel> && node ../../assets/glb_pack.mjs <Ziel>/tp.glb <Ziel>/tp_mobil.glb
# PC: Bild 2048, gedrehte Kordel, runde Fransen. Quest: Bild 1536, schlankere Kordel und Fransen; dieselbe Bildaufteilung.
import io, json, math, os, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gauss
Image.MAX_IMAGE_PIXELS = None
QUELL, ZIEL = sys.argv[1], sys.argv[2]; TAU = 2 * math.pi; ATLAS = 2048; RAND = 4; os.makedirs(ZIEL, exist_ok=True)
MASS = {'laden': (2.16, 1.08), 'stab': (1.5, 1.35), 'kostuem': (1.35, 1.5), 'salon': (2.55, 1.275), 'halle': (1.4175, 1.575), 'laeufer': None, 'garten': (1.65, 1.65), 'sterne': (2.1, 2.1), 'zimmer': (1.265, 1.265)}
LW, LM = 1.7, 0.142 + 0.125 / 2; Y1 = (2.79 - LM) / 6; HALB = LM + 2 * Y1; MASS['laeufer'] = (LW / 2, HALB)
WR = {'trank': 0.43, 'staebe': 0.46, 'hut': 0.44, 'feuer': 0.54, 'schloss': 0.465, 'eule': 0.375}
for k, r in WR.items(): MASS['w_' + k] = (2 * r, 2 * r)
MASS['kordel'] = (0.24, 0.06); MASS['franse'] = (0.12, 0.12)
rng = np.random.default_rng(41)

# ---- Packen: höchste zuerst, jeweils an die tiefste freie Stelle (Himmelslinie)
def packe(ppm):
    T = sorted(((max(8, round(w * ppm)), max(8, round(h * ppm)), n) for n, (w, h) in MASS.items()), key=lambda t: (-t[1], -t[0])); H = np.zeros(ATLAS, int); aus = {}
    for w, h, n in T:
        W, Hh = w + 2 * RAND, h + 2 * RAND; best = None
        if W > ATLAS: return None
        for x in range(0, ATLAS - W + 1, 4):
            y = H[x:x + W].max()
            if best is None or y < best[0]: best = (y, x)
        y, x = best
        if y + Hh > ATLAS: return None
        H[x:x + W] = y + Hh; aus[n] = (x + RAND, y + RAND, w, h)
    return aus
lo, hi = 200.0, 700.0
while hi - lo > 1: m = (lo + hi) / 2; lo, hi = (m, hi) if packe(m) else (lo, m)
PPM, ORT = lo, packe(lo); print('Bildpunkte je Meter', round(PPM), 'belegt', round(sum(w * h for _, _, w, h in ORT.values()) / ATLAS ** 2, 2))

# ---- Weben
def web(n):
    x, y, w, h = ORT[n]; f = np.asarray(Image.open(f'{QUELL}/{n}_farbe.png').convert('RGB').resize((w, h), Image.LANCZOS)).astype(float) / 255; r = np.asarray(Image.open(f'{QUELL}/{n}_hoehe.png').convert('L').resize((w, h), Image.LANCZOS)).astype(float) / 255
    fein = n in ('kordel', 'franse'); Y, X = np.mgrid[0:h, 0:w]; p = 4.4
    if not fein:   # Knoten: versetzte Reihen, Farbbänder quer (abrash), Faserrauschen
        sp = np.floor(X / p); kn = np.abs(np.sin(np.pi * X / p)) ** 0.7 * np.abs(np.sin(np.pi * (Y + (sp % 2) * p / 2) / p)) ** 0.7; band = gauss(rng.normal(0, 1, (h, 1)), (14, 0), mode='reflect'); band = band / (band.std() + 1e-6)
        wolke = gauss(rng.normal(0, 1, (h, w)), 38, mode='reflect'); wolke /= wolke.std() + 1e-6; rau = gauss(rng.normal(0, 1, (h, w)), 0.7, mode='reflect'); rau /= rau.std()
        hell = (0.86 + 0.20 * kn) * (1 + 0.035 * band + 0.035 * wolke + 0.045 * rau)
    else: kn = 0; hell = 1.0
    tief = np.clip(gauss(r, 2.2, mode='nearest') - r, -0.2, 0.2); f = np.clip(f * (hell if fein else hell[..., None]) * (1 - 0.95 * np.clip(tief, 0, 1) * 2.2 + 0.5 * np.clip(-tief, 0, 1))[..., None], 0, 1)
    hoch = gauss(r, 0.8, mode='nearest') * 7.0 + (0.42 * kn if not fein else 0); g = np.zeros((h, w))
    if n == 'sterne': g = np.clip((f.min(2) - 0.52) * 3.2, 0, 1) * 0.75 + np.clip((f[..., 0] - f[..., 2] - 0.32) * 2.5, 0, 1) * 0.22
    if n == 'w_feuer': g = np.clip((f[..., 0] - 0.80) * 6, 0, 1) * (np.hypot(X - w / 2, Y - h * 0.51) < w * 0.215) * 0.55
    if n == 'w_trank': g = np.clip((f[..., 0] - 0.55) * 3, 0, 1) * np.clip((f[..., 2] - f[..., 1] - 0.15) * 4, 0, 1) * 0.40
    if n == 'w_schloss': g = np.clip((f[..., 0] - f[..., 2] - 0.38) * 3, 0, 1) * (Y < h * 0.72) * 0.22
    return f, hoch, g
FA, HO, GL = np.zeros((ATLAS, ATLAS, 3)) + 0.12, np.zeros((ATLAS, ATLAS)) + 2.8, np.zeros((ATLAS, ATLAS)); NM = np.zeros((ATLAS, ATLAS, 3)); NM[..., 2] = 1
for n, (x, y, w, h) in ORT.items():
    f, r, g = web(n); q = RAND; dy, dx = np.gradient(r); N = np.stack([-dx, dy, np.full_like(dx, 1.5)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); s = (slice(y - q, y + h + q), slice(x - q, x + w + q)); P = ((q, q), (q, q))
    FA[s] = np.pad(f, P + ((0, 0),), mode='edge'); NM[s] = np.pad(N, P + ((0, 0),), mode='edge'); GL[s] = np.pad(g, P, mode='edge')
farbe = Image.fromarray((FA * 255 + 0.5).astype(np.uint8)); relief = Image.fromarray(((NM * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8)); glut = Image.fromarray((np.clip(FA * gauss(GL, 0.6)[..., None] * 255, 0, 255)).astype(np.uint8)); farbe.save(f'{ZIEL}/TP_farbe.png'); relief.save(f'{ZIEL}/TP_relief.png'); glut.save(f'{ZIEL}/TP_glut.png')

# ---- Netze
class Netz:
    def __init__(s): s.P, s.N, s.U, s.I, s.n = [], [], [], [], 0
    def dazu(s, P, N, U, I): P = np.asarray(P, float).reshape(-1, 3); s.P.append(P); N = np.asarray(N, float).reshape(-1, 3); s.N.append(N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)); s.U.append(np.asarray(U, float).reshape(-1, 2)); s.I.append(np.asarray(I, int).reshape(-1, 3) + s.n); s.n += len(P)
    def fertig(s): return np.vstack(s.P), np.vstack(s.N), np.vstack(s.U), np.vstack(s.I)
def uv(n, u, v): x, y, w, h = ORT[n]; return np.stack([(x + np.clip(u, 0, 1) * w) / ATLAS, (y + np.clip(v, 0, 1) * h) / ATLAS], -1)
def gitter(nu, nv, dreh=False):
    a = np.arange(nu * nv).reshape(nv, nu); q = np.stack([a[:-1, :-1], a[1:, :-1], a[1:, 1:], a[:-1, 1:]], -1).reshape(-1, 4); I = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); return I[:, ::-1] if dreh else I
DICK = 0.014
class Flaeche:
    """Höhe des Flors: Dicke, sanfte Wellen, eine leicht aufgerollte Ecke (nur rechteckige)"""
    def __init__(s, seed, W=0, D=0, ecke=None, R=0): r = np.random.default_rng(seed); s.k = [(r.uniform(1.2, 3.6) * r.choice([-1, 1]), r.uniform(1.2, 3.6), r.uniform(0, TAU)) for _ in range(5)]; s.W, s.D, s.ecke, s.R = W, D, ecke, R
    def y(s, x, z):
        x, z = np.asarray(x, float), np.asarray(z, float); w = sum(np.sin(a * x + b * z + c) for a, b, c in s.k) / 5; y = DICK + 0.0045 * (1 + w)
        if s.ecke: sx, sz = s.ecke; t = np.clip(((sx * x - s.W / 2 + 0.30) + (sz * z - s.D / 2 + 0.30)) / 0.60, 0, 1); y = y + 0.052 * t ** 2.2 * 2.4
        return y
    def n(s, x, z): e = 0.01; return np.stack([-(s.y(x + e, z) - s.y(x - e, z)) / (2 * e), np.ones_like(np.asarray(x, float)), -(s.y(x, z + e) - s.y(x, z - e)) / (2 * e)], -1)
def rohr(net, P, r, seg, q, zu=False, oben=(0, 1, 0), wdh=None, kachel='kordel'):
    """Rohr entlang P, Bild der gedrehten Kordel längs (gespiegelt wiederholt)"""
    P = np.asarray(P, float); n = len(P); T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if zu else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); O = np.asarray(oben, float); A = np.cross(T, O); A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-9); B = np.cross(A, T)
    if zu: P, T, A, B = (np.vstack([m, m[:1]]) for m in (P, T, A, B)); n += 1
    rr = np.full(n, r) if np.isscalar(r) else np.asarray(r); w = np.linspace(0, TAU, seg + 1); c, s = np.cos(w), np.sin(w); N = A[:, None] * c[None, :, None] + B[:, None] * s[None, :, None]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = L / (0.24 if kachel == 'kordel' else 0.12); t = 1 - np.abs((t % 2) - 1); t = np.repeat(t[:, None], seg + 1, 1); v = np.abs(np.repeat((w / TAU * 2)[None], n, 0) - 1)
    net.dazu(P[:, None] + N * rr[:, None, None], N, uv(kachel, t, v) if kachel == 'kordel' else uv(kachel, v * 0.25 + 0.05, t), gitter(seg + 1, n))
def lathe(net, prof, seg, M, kachel, us=1.0):
    prof = np.asarray(prof, float); w = np.linspace(0, TAU, seg + 1); P = np.stack([prof[:, None, 0] * np.cos(w)[None], np.repeat(prof[:, None, 1], seg + 1, 1), prof[:, None, 0] * np.sin(w)[None]], -1); d = np.gradient(prof, axis=0); N = np.stack([-d[:, None, 1] * np.cos(w)[None], np.repeat(d[:, None, 0], seg + 1, 1), -d[:, None, 1] * np.sin(w)[None]], -1); h = np.linspace(0, 1, len(prof)); R, t = M
    net.dazu((P.reshape(-1, 3) @ R.T) + t, N.reshape(-1, 3) @ R.T, uv(kachel, np.repeat(np.abs(w / TAU * 2 - 1)[None], len(prof), 0) * us, np.repeat(h[:, None], seg + 1, 1)), gitter(seg + 1, len(prof), True))
def franse(net, p, richt, l, fein, fl):
    """Eine Franse: Knoten am Saum, weicher Fall auf den Boden"""
    x, z = p; y0 = float(fl.y(x, z)) - 0.006; j = rng.uniform(-0.35, 0.35); a = math.atan2(richt[1], richt[0]) + j * 0.35; dx, dz = math.cos(a), math.sin(a); l *= rng.uniform(0.86, 1.08); k = rng.uniform(-0.12, 0.12); S = np.array([0, 0.10, 0.22, 0.60, 1.0]) if fein else np.array([0, 0.35, 1.0]); Y = y0 * (1 - S) ** 1.6 + 0.0045
    P = np.stack([x + dx * S * l - dz * k * S ** 2 * l, Y, z + dz * S * l + dx * k * S ** 2 * l], -1); r = np.array([0.0062, 0.0088, 0.0052, 0.0070, 0.0085]) if fein else np.array([0.0085, 0.0062, 0.0092]); rohr(net, P, r, 5 if fein else 3, 0, kachel='franse')
def quaste(net, p, richt, fein, fl):
    x, z = p; a = math.atan2(richt[1], richt[0]); q = np.array([math.cos(a), 0, math.sin(a)]); y = float(fl.y(x, z)); R = np.stack([np.cross(q, [0, 1, 0]), q, [0, 1, 0]], 1); R[:, 0] = np.cross(R[:, 1], R[:, 2]); seg = 14 if fein else 7; t = np.array([x, max(0.026, y * 0.6), z])
    kopf = [(0, 0), (0.012, 0.002), (0.019, 0.012), (0.019, 0.022), (0.011, 0.032), (0.015, 0.036), (0.011, 0.041)] if fein else [(0, 0), (0.018, 0.010), (0.011, 0.032), (0.013, 0.041)]; rock = [(0.012, 0.040), (0.021, 0.060), (0.024, 0.090), (0.027, 0.125), (0.018, 0.128), (0, 0.120)] if fein else [(0.012, 0.040), (0.023, 0.070), (0.027, 0.125), (0, 0.120)]
    lathe(net, kopf, seg, (R, t), 'kordel', 0.25); lathe(net, rock, seg, (R, t), 'franse')
def teiler(a, b, k): return np.linspace(a, b, max(1, round((b - a) / k)) + 1)
def wappen(net, n, fl, fein, hoch=0.0055):
    r = WR[n]; seg = 56 if fein else 32; R = [0, 0.45, 0.80, 1.0] if fein else [0, 0.62, 1.0]; w = np.linspace(0, TAU, seg + 1); rr = np.array(R)[:, None] * r; X, Z = rr * np.cos(w)[None], rr * np.sin(w)[None]; Y = fl.y(X, Z) + hoch * (1 - 0.35 * (rr / r) ** 2)
    net.dazu(np.stack([X, Y, Z], -1), fl.n(X, Z).reshape(-1, 3), uv('w_' + n, X / r / 2 + 0.5, Z / r / 2 + 0.5), gitter(seg + 1, len(R), True)); w = np.linspace(0, TAU, (72 if fein else 36) + 1)[:-1]; rohr(net, np.stack([r * np.cos(w), fl.y(r * np.cos(w), r * np.sin(w)) + 0.004, r * np.sin(w)], -1), 0.0115 if fein else 0.0125, 7 if fein else 4, 0, zu=True)
def rechteck(name, W, D, wap, fein, seed, ecke, kurz='x', mitte=None):
    net, fl = Netz(), Flaeche(seed, W, D, ecke); k = 0.17 if fein else 0.34
    if mitte is None: ax = teiler(0, W / 2, k); az = teiler(0, D / 2, k); uz = az / (D / 2); stueck = [(ax, az, 1, 0)]
    # aufgerollte Ecke braucht feinere Teilung
    def achse(h, extra): a = teiler(0, h, k); a = np.unique(np.round(np.r_[a, [h - q for q in extra]], 5)); return np.r_[-a[:0:-1], a]
    ex = (0.05, 0.11, 0.18, 0.26) if fein else (0.10, 0.22); X = achse(W / 2, ex)
    if mitte is None: Z = achse(D / 2, ex); V = np.abs(Z) / (D / 2)
    else:   # Läufer: Viertel in der Mitte gespiegelt aneinandergereiht
        m, y1, halb = mitte; e = m * y1; inner = np.concatenate([np.linspace(i * y1, (i + 1) * y1, max(1, round(y1 / k)) + 1)[:-1] for i in range(m)]); outer = achse(halb, ex); outer = outer[outer >= 0]; Z = np.r_[inner, e + outer]; tv = np.r_[np.abs(((inner / y1) + 1) % 2 - 1) * y1, outer] / halb
        if m: tv[:len(inner)] = y1 * (1 - np.abs((inner / y1) % 2 - 1)) / halb
        Z = np.r_[-Z[:0:-1], Z]; V = np.r_[tv[:0:-1], tv]
    XX, ZZ = np.meshgrid(X, Z); VV = np.repeat(V[:, None], len(X), 1); net.dazu(np.stack([XX, fl.y(XX, ZZ), ZZ], -1), fl.n(XX, ZZ), uv(name, np.abs(XX) / (W / 2), VV), gitter(len(X), len(Z)))
    # Kante und Kordel rundum
    rd = [(x, -D / 2) for x in X[:-1]] + [(W / 2, z) for z in Z[:-1]] + [(x, D / 2) for x in X[:0:-1]] + [(-W / 2, z) for z in Z[:0:-1]]; Q = np.array(rd); n = len(Q); a = np.vstack([Q, Q[:1]]); y = fl.y(a[:, 0], a[:, 1]); aus = np.stack([np.sign(a[:, 0]) * (np.abs(np.abs(a[:, 0]) - W / 2) < 1e-6), 0 * y, np.sign(a[:, 1]) * (np.abs(np.abs(a[:, 1]) - D / 2) < 1e-6)], -1)
    P = np.stack([np.stack([a[:, 0], y, a[:, 1]], -1), np.stack([a[:, 0], y - DICK + 0.001, a[:, 1]], -1)]); net.dazu(P, np.stack([aus, aus]), uv(name, np.abs(P[..., 0]) / (W / 2) * 0.996, np.full(P.shape[:2], 0.996)), gitter(n + 1, 2, True)); r = 0.0095 if fein else 0.0105
    E = [];   # Ecken der Kordel runden
    for i in range(n): p, vor, nach = Q[i], Q[i - 1], Q[(i + 1) % n]; ist = abs(abs(p[0]) - W / 2) < 1e-6 and abs(abs(p[1]) - D / 2) < 1e-6; E += [p + (vor - p) / np.linalg.norm(vor - p) * 0.02, p + (nach - p) / np.linalg.norm(nach - p) * 0.02] if ist else [p]
    E = np.array(E); rohr(net, np.stack([E[:, 0], fl.y(E[:, 0], E[:, 1]) - 0.004, E[:, 1]], -1), r, 7 if fein else 4, 0, zu=True)
    ab, l = (0.034 if fein else 0.050), 0.105   # Fransen an den Schmalseiten
    for s in (-1, 1):
        b = D if kurz == 'x' else W; N = int((b - 0.05) / ab)
        for i in range(N): t = -b / 2 + 0.025 + (i + 0.5) * (b - 0.05) / N; franse(net, (s * (W / 2 + 0.004), t) if kurz == 'x' else (t, s * (D / 2 + 0.004)), (s, 0) if kurz == 'x' else (0, s), l, fein, fl)
    for sx in (-1, 1):
        for sz in (-1, 1): quaste(net, (sx * (W / 2 + 0.004), sz * (D / 2 + 0.004)), (sx, sz), fein, fl)
    if wap: wappen(net, wap, fl, fein)
    return net
def rund(name, R, fein, seed, r0=0.0, r1=None, voll=False, wap=None, saum=True, l=0.06):
    net, fl = Netz(), Flaeche(seed); r1 = r1 or R; seg = 80 if fein else 44; k = 0.20 if fein else 0.36; rr = np.linspace(r0, r1, max(1, round((r1 - r0) / k)) + 1)[:, None]; w = np.linspace(0, TAU, seg + 1); X, Z = rr * np.cos(w)[None], rr * np.sin(w)[None]; U = uv(name, X / R / 2 + 0.5, Z / R / 2 + 0.5) if voll else uv(name, np.abs(X) / R, np.abs(Z) / R); net.dazu(np.stack([X, fl.y(X, Z), Z], -1), fl.n(X, Z), U, gitter(seg + 1, len(rr), True))
    if saum:
        a = np.stack([R * np.cos(w), R * np.sin(w)], -1); y = fl.y(a[:, 0], a[:, 1]); P = np.stack([np.stack([a[:, 0], y, a[:, 1]], -1), np.stack([a[:, 0], y - DICK + 0.001, a[:, 1]], -1)]); N = np.stack([a[:, 0], 0 * y, a[:, 1]], -1); net.dazu(P, np.stack([N, N]), U.reshape(len(rr), seg + 1, 2)[-1:].repeat(2, 0), gitter(seg + 1, 2)); q = w[:-1]; rohr(net, np.stack([R * np.cos(q), fl.y(R * np.cos(q), R * np.sin(q)) - 0.004, R * np.sin(q)], -1), 0.0095 if fein else 0.0105, 7 if fein else 4, 0, zu=True)
        N = int(TAU * R / (0.040 if fein else 0.062))
        for i in range(N): t = TAU * (i + 0.5) / N; franse(net, ((R + 0.004) * math.cos(t), (R + 0.004) * math.sin(t)), (math.cos(t), math.sin(t)), l, fein, fl)
    if wap: wappen(net, wap, fl, fein)
    return net
def alle(fein):
    global rng; rng = np.random.default_rng(7); Z = 1.265
    A = {'TP_Teppich_Laden': rechteck('laden', 4.32, 2.16, 'trank', fein, 1, (1, 1)), 'TP_Teppich_Stab': rechteck('stab', 3.0, 2.7, 'staebe', fein, 2, (-1, 1)), 'TP_Teppich_Kostuem': rechteck('kostuem', 2.7, 3.0, 'hut', fein, 3, (1, 1), 'z'), 'TP_Teppich_Salon': rechteck('salon', 5.1, 2.55, 'feuer', fein, 4, (-1, 1)),
         'TP_Teppich_Halle': rechteck('halle', 2.835, 3.15, 'schloss', fein, 5, (1, -1), 'z'), 'TP_Teppich_Laeufer': rechteck('laeufer', LW, 2 * (4 * Y1 + HALB), None, fein, 6, (1, 1), 'z', (4, Y1, HALB)), 'TP_Teppich_Kurz': rechteck('laeufer', LW, 2 * (2 * Y1 + HALB), None, fein, 7, (-1, 1), 'z', (2, Y1, HALB)),
         'TP_Teppich_Garten': rund('garten', 1.65, fein, 8, l=0.075), 'TP_Teppich_Sterne': rund('sterne', 1.05, fein, 9, voll=True), 'TP_Teppich_Zimmer': None, 'TP_Teppich_Zimmer_T': rund('zimmer', Z, fein, 10, Z * 0.40, Z - 0.098, saum=False)}
    a, b = rund('zimmer', Z, fein, 10, Z - 0.098, Z), rund('zimmer', Z, fein, 10, 0, Z * 0.40, saum=False, wap='eule'); P, N, U, I = b.fertig(); a.dazu(P, N, U, I); A['TP_Teppich_Zimmer'] = a; return A
def glb(pfad, A, fein, px, rel, gl, q):
    J = {'asset': {'version': '2.0', 'generator': 'tools/schloss/teppich/weben.py'}, 'extensionsUsed': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'textures': [],
         'materials': [{'name': 'TP', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.9}, 'normalTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1], 'emissiveTexture': {'index': 2}}]}; B = bytearray()
    def view(b, ziel=None): B.extend(b'\0' * (-len(B) % 4)); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), **({'target': ziel} if ziel else {})}); B.extend(b); return len(J['bufferViews']) - 1
    def acc(a, typ, ct, ziel, mm=False): a = np.ascontiguousarray(a); J['accessors'].append({'bufferView': view(a.tobytes(), ziel), 'componentType': ct, 'count': a.shape[0] if typ != 'SCALAR' else a.size, 'type': typ, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}); return len(J['accessors']) - 1
    for n, net in A.items():
        P, N, U, I = net.fertig(); a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; I = I[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-10]
        J['meshes'].append({'name': n, 'primitives': [{'attributes': {'POSITION': acc(P.astype('<f4'), 'VEC3', 5126, 34962, True), 'NORMAL': acc(N.astype('<f4'), 'VEC3', 5126, 34962), 'TEXCOORD_0': acc(U.astype('<f4'), 'VEC2', 5126, 34962)}, 'indices': acc(I.astype('<u2').reshape(-1), 'SCALAR', 5123, 34963), 'material': 0}]}); J['nodes'].append({'name': n, 'mesh': len(J['meshes']) - 1}); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1); print(os.path.basename(pfad), n, len(I), 'Dreiecke', len(P), 'Ecken')
    for nm, bild, g in (('TP_farbe', farbe, px), ('TP_relief', relief, rel), ('TP_glut', glut, gl)): o = io.BytesIO(); bild.resize((g, g), Image.LANCZOS).save(o, 'WEBP', quality=q if nm == 'TP_farbe' else 84, method=6); J['images'].append({'name': nm, 'mimeType': 'image/webp', 'bufferView': view(o.getvalue())}); J['textures'].append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(J['images']) - 1}}}); print(nm, g, len(o.getvalue()) // 1024, 'KB')
    J['buffers'] = [{'byteLength': len(B)}]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); B.extend(b'\0' * (-len(B) % 4)); open(pfad, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + bytes(B)); print(pfad, os.path.getsize(pfad) // 1024, 'KB')
glb(f'{ZIEL}/tp.glb', alle(True), True, 2048, 2048, 512, 88); glb(f'{ZIEL}/tp_mobil.glb', alle(False), False, 1536, 768, 256, 82)
