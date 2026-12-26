# Kronen der Laubbäume und Büsche neu aufbauen: weiches Blätterdach aus den alten Klumpen, davor Zweige als echte Form.
#   KIT=pc|mobil python3 kronen.py <alt.json (dump.mjs)> <zweige.json> <ziel.glb>
import numpy as np, json, sys, os, struct, zlib
from insel import inseln
import bpy
MOBIL = os.environ.get('KIT') == 'mobil'; NUR = os.environ.get('NUR'); alt, zw, ziel = sys.argv[1:4]; D = json.load(open(alt)); Z = json.load(open(zw)); MITTEL = Z['mittel']; Z = Z['zweige']; G, Q, M = 2048, 1024, 341.33
lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
from PIL import Image; ALTM = np.array([0.4998, 0.4955, 0.4415]); FREI = lin(np.asarray(Image.open(os.path.join(os.path.dirname(zw), 'laub_farbe.png')).convert('RGB')) / 255.0)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def kugel(P):   # achsenparalleles Ellipsoid durch die (teils weggeschnittene) Hülle
    m = P.mean(0); X = P - m; A = np.concatenate([X ** 2, X], 1); w, *_ = np.linalg.lstsq(A, np.ones(len(A)), rcond=None); a, b = w[:3], w[3:]
    if (a <= 0).any(): c = (P.min(0) + P.max(0)) / 2; return c, (P.max(0) - P.min(0)) / 2
    c = -b / (2 * a); r = np.sqrt((1 + (a * c * c).sum()) / a); g = (P.max(0) - P.min(0)) / 2
    return (m + c, r) if (r < 1.6 * g).all() and (r > 0.7 * g).all() else ((P.min(0) + P.max(0)) / 2, g)
class Feld:   # Abstandsfeld: Ellipsoide und kleine Beulen, weich verschmolzen
    def __init__(s, E, rng, beule=0.42, zahl=13):
        s.E = E; K = []
        for c, r in E:
            i = np.arange(zahl); y = 1 - 2 * (i + 0.5) / zahl; w = i * 2.39996 + rng.uniform(0, 7); q = np.sqrt(1 - y * y); d = norm(np.stack([q * np.cos(w), y, q * np.sin(w)], 1) + rng.normal(0, 0.16, (zahl, 3)))
            for v in d: rr = beule * r.min() * rng.uniform(0.75, 1.2); K.append((c + v * (r - rr * 0.62), rr))
        s.K = K
    def __call__(s, P, k=0.16, beulen=True):
        a = np.full(len(P), 1e9)
        for c, r in s.E: q = (P - c) / r; l = np.linalg.norm(q, axis=1); d = (l - 1) * r.min() if False else l * (l - 1) / np.maximum(np.linalg.norm(q / r, axis=1), 1e-6); h = np.clip(0.5 + 0.5 * (d - a) / k, 0, 1); a = d * (1 - h) + a * h - k * h * (1 - h)
        if beulen:
            for c, r in s.K: d = np.linalg.norm(P - c, axis=1) - r; h = np.clip(0.5 + 0.5 * (d - a) / (k * 0.6), 0, 1); a = d * (1 - h) + a * h - 0.6 * k * h * (1 - h)
        return a
    def normale(s, P, k=0.5, e=0.05):
        N = np.zeros_like(P)
        for i in range(3): d = np.zeros(3); d[i] = e; N[:, i] = s(P + d, k, True) - s(P - d, k, True)
        return norm(N)
def huelle(F, schritt, k=0.16, beulen=True):
    from skimage.measure import marching_cubes
    lo = np.min([c - r for c, r in F.E], 0) - 0.6; hi = np.max([c + r for c, r in F.E], 0) + 0.6; ax = [np.arange(lo[i], hi[i] + schritt, schritt) for i in range(3)]; X = np.stack(np.meshgrid(*ax, indexing='ij'), -1); W = F(X.reshape(-1, 3), k, beulen).reshape(X.shape[:3])
    P, I, _, _ = marching_cubes(W, 0, spacing=(schritt,) * 3); P = P + lo; I = I[:, ::-1] if np.einsum('ij,ij->i', np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), F.normale(P[I].mean(1))).mean() < 0 else I
    return P, I
def duenn(P, I, n):   # Blender: Kanten zusammenlegen bis n Dreiecke
    if len(I) <= n: return P, I
    m = bpy.data.meshes.new('x'); m.from_pydata(P.tolist(), [], I.tolist()); o = bpy.data.objects.new('x', m); bpy.context.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = n / len(I); d.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles(); A = np.array([v.co[:] for v in q.vertices]); B = np.array([t.vertices[:] for t in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return A, B
class Netz:
    def __init__(s): s.P, s.N, s.U, s.C, s.I, s.n = [], [], [], [], [], 0
    def dazu(s, P, N, U, C, I): s.P.append(P); s.N.append(N); s.U.append(U); s.C.append(C); s.I.append(np.asarray(I).reshape(-1, 3) + s.n); s.n += len(P)
    def fertig(s): return [np.concatenate(x) for x in (s.P, s.N, s.U, s.C)] + [np.concatenate(s.I)]
class Krone:
    def __init__(s, name, teile, art, seed):
        s.rng = np.random.default_rng(seed); s.art = art; T = [t for t in teile if 'Laub' in t['m']]; P = np.concatenate([np.array(t['P']).reshape(-1, 3) for t in T]); C = np.concatenate([np.array(t['F']).reshape(-1, 3) for t in T]); I = []; v = 0
        for t in T: I.append(np.array(t['I']).reshape(-1, 3) + v); v += len(t['P']) // 3
        I = np.concatenate(I); l, k = inseln(P, I); z = np.bincount(l); gross = 14 if name.endswith('_rand') else 60; s.E = [kugel(np.unique(P[I[l == i]].reshape(-1, 3).round(3), axis=0)) for i in np.where(z >= gross)[0]]; bl = np.unique(I[np.isin(l, np.where(z < gross)[0])]); ke = np.unique(I[np.isin(l, np.where(z >= gross)[0])])
        s.FP, s.FC = P[bl], C[bl]; s.box = P.min(0), P.max(0); s.kern = C[ke].mean(0); s.blatt = C[bl].mean(0); s.F = Feld(s.E, s.rng); from scipy.spatial import cKDTree; s.baum = cKDTree(s.FP); s.hg = np.percentile(s.FC.mean(1), (12, 92)); s.gr = np.mean([r.mean() for _, r in s.E]); s.mass = 1.0; s.satt = {'blueten': 1.55, 'laub': 1.16, 'tanne': 1.10}[art]
    def farbe(s, P):   # Farbe der alten Blätter ringsum, geglättet
        d, i = s.baum.query(P, k=min(60, len(s.FP))); w = 1 / (0.25 + d); F = (s.FC[i] * w[..., None]).sum(1) / w.sum(1)[:, None]; g = F.mean(1, keepdims=True)
        if s.art == 'blueten': t = np.clip((g - s.hg[0]) / (s.hg[1] - s.hg[0]), 0, 1); return np.array([0.86, 0.26, 0.40]) * (1 - t) + np.array([1.0, 0.60, 0.70]) * t
        return np.maximum(0.004, g + (F - g) * s.satt)
    def schatten(s, P, N):   # Nischen, Unterseite, unten in der Krone
        a = np.clip(s.F(P + N * 0.55 * s.mass, 0.10) / (0.55 * s.mass), 0, 1) * 0.55 + np.clip(s.F(P + N * 1.3 * s.mass, 0.10) / (1.3 * s.mass), 0, 1) * 0.45; h = np.clip((P[:, 1] - s.box[0][1]) / (s.box[1][1] - s.box[0][1]), 0, 1)
        return (0.56 + 0.44 * a ** 0.8) * (0.80 + 0.34 * h) * (0.90 + 0.10 * np.clip(N[:, 1] * 1.6 + 0.6, 0, 1))
    def dach(s, X, P, I, hell=1.0, ball=0.28):   # Hülle mit Blätterdach: je Klumpen und Hauptrichtung ein Bildstück an zufälliger Stelle
        ex, ey = (Q, 0) if s.art == 'blueten' else (0, 0); m = P[I].mean(1); A = np.stack([np.linalg.norm((m - c) / r, axis=1) for c, r in s.E], 1).argmin(1); c = np.array([e[0] for e in s.E]); r = np.array([e[1] for e in s.E]); d = norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])) + 0.6 * norm((m - c[A]) / r[A]); ach = np.abs(d).argmax(1); vz = d[np.arange(len(d)), ach] > 0; key = A * 6 + ach * 2 + vz
        N0 = s.F.normale(P, 0.45); mitte = (s.box[0] + s.box[1]) / 2; na = np.array([e[0] for e in s.E])
        for k in np.unique(key):
            q = np.where(key == k)[0]; ecke, inv = np.unique(I[q], return_inverse=True); p = P[ecke]; a = ach[q[0]]; e = [i for i in range(3) if i != a]; u = p[:, e] - p[:, e].min(0)
            if s.rng.random() < 0.5: u = u[:, ::-1]
            u = u / s.mass * M; g = u.max(0); f = min(1.0, (Q - 16) / g.max()); u = u * f; g = g * f; u = u + s.rng.uniform(0, 1, 2) * (Q - 12 - g) + 6 + np.array([ex, ey]); n = norm(N0[ecke] * (1 - ball) + ball * norm((p - na[A[q[0]]]) / r[A[q[0]]])); F = s.farbe(p) * (s.schatten(p, n) * hell)[:, None] * s.kf; X.dazu(p, n, u / G, F, inv.reshape(-1, 3))
    def zweige(s, X, n, ecken, laenge, hub=1.0, unten=0.55):   # Zweige über die Hülle verteilen (gleichmäßig), wie Schindeln nach außen und unten
        P, I = s.dicht; a = P[I]; fl = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) / 2; nn = norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])); w = fl * np.where(nn[:, 1] < -0.45, unten, 1.0); t = s.rng.choice(len(I), n * 9, p=w / w.sum()); b = s.rng.dirichlet((1, 1, 1), n * 9); K = (a[t] * b[..., None]).sum(1)
        wahl = [0]; ab = np.linalg.norm(K - K[0], axis=1)   # der jeweils entfernteste Punkt: gleichmäßig
        for _ in range(n - 1): j = int(ab.argmax()); wahl.append(j); ab = np.minimum(ab, np.linalg.norm(K - K[j], axis=1))
        p = K[wahl]; N = s.F.normale(p, 0.35); F = s.farbe(p); sch = s.schatten(p, N); T = [z for z in Z if z['art'] == s.art]; rng = s.rng
        for i in range(n):
            z = T[rng.integers(len(T))]; e = np.array(z['ecken'][str(ecken)]); l = laenge * s.mass * rng.uniform(0.82, 1.18); mm = l / z['n']; nr = N[i]; tan = np.array([0, -1.0, 0]) + rng.normal(0, 0.75, 3) + nr * 0.0; tan = norm(tan - nr * (tan @ nr)); he = (rng.uniform(0.30, 0.72) if MOBIL else rng.uniform(0.35, 0.95)) * hub; g = norm(tan * 0.86 + nr * he); f = norm(nr - g * (nr @ g)); se = np.cross(f, g); x = (e[:, 0] - z['n'] / 2) * mm; y = e[:, 1] * mm; yy = y / l
            q = p[i] - nr * 0.10 * s.mass - g * 0.16 * l + se * x[:, None] + g * y[:, None] + f * (-0.45 * np.abs(x) - 0.22 * l * yy ** 2)[:, None]; n1 = norm(nr * 0.85 + f * 0.25 + se * (x / l * 0.8)[:, None]); hell = rng.uniform(0.86, 1.20); C = F[i] * s.kf * (max(0.5, sch[i]) * hell * (0.80 + 0.36 * yy))[:, None] * (1 + rng.normal(0, 0.035, 3)); u = (e + [z['x'], z['y']]) / G
            I2 = np.array(ohren(e)); kr = np.cross(q[I2[0][1]] - q[I2[0][0]], q[I2[0][2]] - q[I2[0][0]]); I2 = I2 if kr @ f > 0 else I2[:, ::-1]; X.dazu(q, n1, u, C, I2)
class Tanne(Krone):   # Nadelbaum: Quirle aus dachförmigen Zweigen, benachbarte teilen sich die Täler (geschlossenes Kleid)
    def __init__(s, name, teile, seed):
        s.rng = np.random.default_rng(seed); s.art = 'tanne'; s.satt = 1.10; T = [t for t in teile if 'Laub' in t['m']]; P = np.concatenate([np.array(t['P']).reshape(-1, 3) for t in T]); s.FP, s.FC = P, np.concatenate([np.array(t['F']).reshape(-1, 3) for t in T]); from scipy.spatial import cKDTree; s.baum = cKDTree(P); R = [t for t in teile if 'Rinde' in t['m']]
        Q = np.concatenate([np.array(t['P']).reshape(-1, 3) for t in R]); I = []; v = 0
        for t in R: I.append(np.array(t['I']).reshape(-1, 3) + v); v += len(t['P']) // 3
        I = np.concatenate(I); l, _ = inseln(Q, I); k = np.bincount(l).argmax(); Q = Q[np.unique(I[l == k])]; h = np.linspace(Q[:, 1].min(), Q[:, 1].max(), 7); A = [(y, *Q[np.abs(Q[:, 1] - y) < (h[1] - h[0]) * 0.6][:, [0, 2]].mean(0)) for y in h if (np.abs(Q[:, 1] - y) < (h[1] - h[0]) * 0.6).any()]; s.achse = np.array(A); s.stamm = Q[:, 1].max()
        ac = s.mitte(P[:, 1]); r = np.hypot(P[:, 0] - ac[:, 0], P[:, 2] - ac[:, 2]); s.y0, s.y1 = P[:, 1].min(), P[:, 1].max(); H = np.linspace(s.y0, s.y1, 13); m = [(0.5 * (a + b), np.percentile(r[(P[:, 1] >= a) & (P[:, 1] < b)], 96)) for a, b in zip(H[:-1], H[1:]) if ((P[:, 1] >= a) & (P[:, 1] < b)).sum() > 3]; m = np.array(m); s.form = np.polyfit(m[:, 0], m[:, 1], 2); s.box = P.min(0), P.max(0)
    def mitte(s, y): return np.stack([np.interp(y, s.achse[:, 0], s.achse[:, 1]), y, np.interp(y, s.achse[:, 0], s.achse[:, 2])], -1)
    def radius(s, y): t = (y - s.y0) / (s.y1 - s.y0); return np.maximum(0.06, np.polyval(s.form, y)) * np.clip((1.03 - t) / 0.16, 0, 1) ** 0.7
    def kleid(s, X, quirle, aeste, fein, zeder=False):   # fein: 0 = zwei Dreiecke je Zweig, 1 = First, 2 = gezackte Ränder
        rng = s.rng; H = s.y1 - s.y0; streifen = [z for z in Z if z['art'] == 'tanne']; Rm = s.radius(np.linspace(s.y0, s.y1, 9)).max()
        # dunkler Kern aus dichten Nadeln: verdeckt den Stamm, füllt die Lücken zwischen den Quirlen
        se, ri = {2: (12, 7), 1: (9, 5), 0: (6, 3)}[fein]; kr = {2: 0.42, 1: 0.47, 0: 0.60}[fein]; P, U, N_, C_, I_ = [], [], [], [], []
        if MOBIL and fein < 2:   # nur Brille, wenig Dreiecke: je Stockwerk ein Kegel mit gezacktem Rand (Spitzen hängen, Täler liegen höher und weiter innen), kostet so viel wie eine Röhre
            se, ri, kr, ueb = ((8, 8, 0.58, 1.65), (5, 4, 0.76, 1.95))[1 - fein]; um = lambda f: (1 - abs(1 - 2 * f)) if fein else f   # nah: Bild hin und zurück, doppelt so dicht
            for r in range(ri):
                t = r / ri; h = H * 0.95 / ri; y = s.y0 + H * 0.04 + h * r; R = float(s.radius(y + 0.15 * h)) * kr; yo = min(y + h * ueb, s.y1 - 0.01 * H); b = len(P); dreh = 0.5 * (r % 2) + 0.17 * r
                for k in range(2 * se + 1):
                    a = 2 * np.pi * ((k % (2 * se)) / 2 + dreh) / se; d = np.array([np.cos(a), 0, np.sin(a)]); tip = k % 2 == 0; y_ = y - 0.10 * h if tip else y + 0.24 * h; m = s.mitte(y_)
                    P.append(m + d * R * (1.12 if tip else 0.74)); U.append((Q + 40 + 940 * um(k / (2 * se)), Q + 740 + (250 if tip else 176))); N_.append(d + [0, 0.45, 0]); C_.append(1.02 if tip else 0.56)
                for k in range(se): a = 2 * np.pi * (k + 0.5 + dreh) / se; P.append(s.mitte(yo)); U.append((Q + 40 + 940 * um((k + 0.5) / se), Q + 740 + 20)); N_.append(np.array([np.cos(a), 0.5, np.sin(a)])); C_.append(0.26)
                for k in range(2 * se): I_.append((b + k, b + 2 * se + 1 + k // 2, b + k + 1))
        else:
            for r in range(ri):   # jeder Ring ein eigenes Band mit dem ganzen Nadelbild, unten ausgestellt
                for o in (0, 1):
                    t = (r + o) / ri; y = s.y0 + H * (0.04 + 0.95 * t); R = float(s.radius(y)) * kr * (1.16 if o == 0 else 0.98) * (1 if t < 0.99 else 0.25); m = s.mitte(y)
                    for k in range(se + 1): a = 2 * np.pi * (k % se + 0.5 * (r % 2)) / se; d = np.array([np.cos(a), 0, np.sin(a)]); P.append(m + d * R); U.append((Q + 40 + 940 * k / se, Q + 740 + (250 if o == 0 else 24))); N_.append(d + [0, 0.35, 0]); C_.append(0.62 if o == 0 else 0.34)
                b = r * 2 * (se + 1)
                for k in range(se): c = b + k; e_ = c + se + 1; I_ += [(c, e_, c + 1), (c + 1, e_, e_ + 1)]
        P = np.array(P); X.dazu(P, norm(np.array(N_)), np.array(U) / G, s.farbe(P) * s.kf * np.array(C_)[:, None], I_)
        for q in range(quirle):
            t = (q + 0.35) / quirle; t = 1 - (1 - t) ** 1.12; yt = s.y0 + H * t; R = float(s.radius(yt)); if_oben = np.clip((t - 0.62) / 0.38, 0, 1); hang = R * ((0.24 if zeder else 0.42) * (1 - if_oben) - 0.55 * if_oben) + 0.05 * H / quirle; ya = min(yt + hang, s.y1 - 0.04 * H * (1 - t)); n = max(5, int(round(aeste * (0.45 + 0.55 * R / Rm)))); kurz = 0.80 if fein == 2 and q % 2 else 1.0
            w0 = rng.uniform(0, 7); W = w0 + 2 * np.pi * (np.arange(n) + rng.uniform(-0.16, 0.16, n)) / n; L = R * kurz * rng.uniform(0.86, 1.14, n)
            m = s.mitte(ya); T = np.concatenate([W, [W[0] + 2 * np.pi]]); tal = (T[:-1] + T[1:]) / 2; LT = np.minimum(L, np.roll(L, -1)) * 0.60
            def ort(w, l, heb=0.0): u = l / max(R, 1e-3); y = ya + (yt - ya) * u ** 1.25 + 0.10 * R * np.clip(u - 0.72, 0, 1) / 0.28 * (1 - if_oben) + heb * R; return np.array([m[0] + np.cos(w) * l, y, m[2] + np.sin(w) * l])
            for i in range(n):
                w, l = W[i], L[i]; wl, wr = tal[i - 1] - (2 * np.pi if i == 0 else 0), tal[i]; ll, lr = LT[i - 1], LT[i]; z = streifen[rng.integers(len(streifen))]; bx, by = z['x'], z['y'] + z['h'] / 2; hb = z['h'] / 2 - 3; hell = rng.uniform(0.84, 1.16)
                if fein == 2: st = [(0.0, 0, 0.02, 0.5), (0.30, 0.5 * ll / l / 0.60, 0.05, 0.5), (0.42, 0, 0.07, 0), (0.60, 0, 0.06, 0), (0.78, 0, 0.03, 0), (1, 0, 0, 0)]
                p, uv, hh, seite = [], [], [], []
                def e(P_, u, v, hl, se): p.append(P_); uv.append((bx + 6 + u * (z['n'] - 14), by + v * hb)); hh.append(hl); seite.append(se); return len(p) - 1
                a = e(ort(w, 0.03 * R), 0, 0, 0.42, 0); D3 = []; sp = e(ort(w, l), 1, 0, 1.22, 0)
                if fein == 0: b, c = e(ort(wl, ll), 0.52, -1, 0.72, -1), e(ort(wr, lr), 0.52, 1, 0.72, 1); D3 = [(a, b, sp), (a, sp, c)]
                elif fein == 1: b, c, f = e(ort(wl, ll), 0.52, -1, 0.66, -1), e(ort(wr, lr), 0.52, 1, 0.66, 1), e(ort(w, l * 0.55, 0.09), 0.55, 0, 1.0, 0); D3 = [(a, b, f), (b, sp, f), (a, f, c), (f, sp, c)]
                else:   # First mit fünf Stützen, Rand in vier Zacken
                    F_ = [a] + [e(ort(w, l * u, 0.085 * np.sin(np.pi * min(1, u * 1.15))), u, 0, 0.55 + 0.6 * u, 0) for u in (0.36, 0.58, 0.79)] + [sp]
                    for se, wt, lt in ((-1, wl, ll), (1, wr, lr)):
                        def rand(u, br): ww = w + (wt - w) * br; return e(ort(ww, l * u, -0.012), u * 0.94, se * min(1, br * (0.55 + 0.75 * u)), 0.60 + 0.62 * u, se)
                        g = [e(ort(wt, lt), 0.50, se, 0.62, se), rand(0.80 * rng.uniform(0.94, 1.05), 0.62), rand(0.72, 0.36), rand(0.95 * rng.uniform(0.95, 1.03), 0.30), rand(0.86, 0.13)]
                        for d in ((F_[0], g[0], F_[1]), (F_[1], g[0], g[2]), (g[0], g[1], g[2]), (F_[1], g[2], F_[2]), (F_[2], g[2], g[4]), (g[2], g[3], g[4]), (F_[2], g[4], F_[3]), (F_[3], g[4], F_[4])): D3.append(d if se < 0 else (d[0], d[2], d[1]))
                p = np.array(p); rad = np.array([np.cos(w), 0, np.sin(w)]); quer = np.array([-np.sin(w), 0, np.cos(w)]); u_ = np.array([x[0] for x in uv]); u_ = (u_ - u_.min()) / (np.ptp(u_) + 1e-9); N = norm(rad * (0.55 + 0.35 * u_[:, None]) + np.array([0, 0.62 - 0.25 * if_oben, 0]) + quer * (0.38 * np.array(seite))[:, None]); D3 = np.array(D3); kr = np.cross(p[D3[0][1]] - p[D3[0][0]], p[D3[0][2]] - p[D3[0][0]]); D3 = D3 if kr[1] > 0 else D3[:, ::-1]
                C = s.farbe(p) * s.kf * (np.array(hh) * hell * (0.80 + 0.30 * t))[:, None] * (1 + rng.normal(0, 0.03, 3)); X.dazu(p, N, np.array(uv) / G, C, D3)
        # Spitze: schmaler Trieb aus drei Flächen
        z = streifen[0]; m = s.mitte(s.y1); hs = 0.11 * H; b = 0.035 * H; w = rng.uniform(0, 7); p = [m + [0, 0.02 * H, 0]]; uv = [(z['x'] + z['n'] - 12, z['y'] + z['h'] / 2)]
        for i in range(4): a = w + 2 * np.pi * i / 3; p.append(m + [np.cos(a) * b, -hs, np.sin(a) * b]); uv.append((z['x'] + 560, z['y'] + 20 + i * (z['h'] - 40) / 3))
        p = np.array(p); N = norm(np.concatenate([[[0, 1, 0]], norm(p[1:] - (m - [0, hs, 0])) + [0, 0.4, 0]])); X.dazu(p, N, np.array(uv) / G, s.farbe(p) * s.kf * np.array([1.2, 1, 1, 1, 1])[:, None], [(0, 2, 1), (0, 3, 2), (0, 4, 3)])
def ohren(P):   # Vieleck in Dreiecke zerlegen
    n = len(P); V = list(range(n)); fl = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); T = []; kr = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); vz = 1 if fl > 0 else -1
    while len(V) > 3:
        best = None
        for i in range(len(V)):
            a, b, c = V[i - 1], V[i], V[(i + 1) % len(V)]
            if kr(a, b, c) * vz <= 1e-6 or any(kr(a, b, j) * vz >= 0 and kr(b, c, j) * vz >= 0 and kr(c, a, j) * vz >= 0 for j in V if j not in (a, b, c)): continue
            l = [np.linalg.norm(np.subtract(P[x], P[y])) for x, y in ((a, b), (b, c), (c, a))]; g = kr(a, b, c) * vz / max(l) ** 2
            if best is None or g > best[0]: best = (g, i)
        i = best[1] if best else 0; T.append((V[i - 1], V[i], V[(i + 1) % len(V)])); V.pop(i)
    return T + [tuple(V)]
def schreibe(ziel, B):   # B: {name: {'netz': (P,N,U,C,I)}} -> GLB ohne Bilder (die hängt packe.sh an)
    J = {'asset': {'version': '2.0', 'generator': 'laubwerk'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'materials': [{'name': 'LW_Leaves_Krone', 'doubleSided': True, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.9, 'baseColorFactor': [STARK, STARK, STARK, 1], 'baseColorTexture': {'index': 0}}}], 'images': [], 'textures': [{'source': 0}], 'samplers': [{}]}; blob = b''
    def acc(A, typ, ziel=34962, grenzen=False, normiert=False):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': A.nbytes, 'target': ziel}); a = {'bufferView': len(J['bufferViews']) - 1, 'componentType': {np.dtype('float32'): 5126, np.dtype('uint16'): 5123, np.dtype('uint32'): 5125}[A.dtype], 'count': len(A), 'type': typ}
        if grenzen: a['min'], a['max'] = A.min(0).tolist(), A.max(0).tolist()
        if normiert: a['normalized'] = True
        blob += A.tobytes(); J['accessors'].append(a); return len(J['accessors']) - 1
    for n, (P, N, U, C, I) in B.items():
        C = C / STARK; C = C / np.maximum(1, C.max(1, keepdims=True)); C = np.concatenate([np.clip(C, 0, 1), np.ones((len(C), 1))], 1); pr = {'attributes': {'POSITION': acc(P.astype(np.float32), 'VEC3', grenzen=True), 'NORMAL': acc(N.astype(np.float32), 'VEC3'), 'TEXCOORD_0': acc(U.astype(np.float32), 'VEC2'), 'COLOR_0': acc((C * 65535).round().astype(np.uint16), 'VEC4', normiert=True)}, 'indices': acc(I.ravel().astype(np.uint16 if len(P) < 65536 else np.uint32), 'SCALAR', 34963), 'material': 0}
        J['meshes'].append({'primitives': [pr]}); J['nodes'].append({'name': n, 'mesh': len(J['meshes']) - 1}); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    b = open(os.path.join(os.path.dirname(zw), 'laub_mobil.webp' if MOBIL else 'laub.webp'), 'rb').read(); blob += b'\0' * (-len(blob) % 4); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b)}); blob += b; J['images'] = [{'name': 'LW_farbe', 'bufferView': len(J['bufferViews']) - 1, 'mimeType': 'image/webp'}]; J['textures'] = [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}]; J['extensionsUsed'] = ['EXT_texture_webp']
    if not MOBIL: b = open(os.path.join(os.path.dirname(zw), 'laub_relief.webp'), 'rb').read(); blob += b'\0' * (-len(blob) % 4); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b)}); blob += b; J['images'].append({'name': 'LW_relief', 'bufferView': len(J['bufferViews']) - 1, 'mimeType': 'image/webp'}); J['textures'].append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 1}}}); J['materials'][0]['normalTexture'] = {'index': 1}
    blob += b'\0' * (-len(blob) % 4); J['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(J).encode(); js += b' ' * (-len(js) % 4); open(ziel, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(js) + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\0' + blob)
STARK = 2.4   # Helligkeit im Stoff, damit satte Farben nicht an der Grenze der Eckfarben (1,0) hängen bleiben
# Stufen: (Dreiecke der Hülle, Zweige, Ecken je Zweig, Länge in m)
STUFEN = {'pc': {'': (2600, 760, 11, 0.95), '_mittel': (800, 330, 6, 1.05), '_fern': (380, 100, 4, 1.25)}, 'mobil': {'': (560, 340, 5, 0.86), '_mittel': (300, 130, 4, 1.00), '_fern': (215, 30, 4, 1.10)}}['mobil' if MOBIL else 'pc']
BUSCH = {'pc': {'': (900, 420, 8, 0.95), '_mittel': (260, 170, 5, 1.05), '_fern': (110, 60, 4, 1.25)}, 'mobil': {'': (240, 150, 5, 1.0), '_mittel': (130, 66, 4, 1.10), '_fern': (84, 18, 4, 1.20)}}['mobil' if MOBIL else 'pc']
RAND = (190, 34, 4, 1.1) if MOBIL else (320, 100, 4, 1.2); WEIT = ((165, 0, 4, 1), (100, 0, 4, 1)) if MOBIL else ((270, 30, 4, 1.3), (130, 0, 4, 1)); LISTEN = {}; SATT = 1.16
BAEUME = 'Oak Birch Cherry CommonTree_2 CommonTree_4 CommonTree_5 Birch_2 TallThick_1 TallThick_3 TwistedTree_1 TwistedTree_2 CommonTree_3_rand CommonTree_5_rand Apfelbaum'.split(); BUESCHE = 'Bloom Briar Hedge Bush_Common_Flowers Bush_Large Bush_Long_2 Bush2x2 BushRound'.split()
TANNEN = 'Pine Pine_2 Pine_4 Pine_5 GiantPine_1 GiantPine_3 Pine_1_rand Pine_3_rand Pine_5_rand'.split()
# (Quirle, Zweige je Quirl, Feinheit); Weitstufe und Horizont wie beim Laub angehängt
TSTUFEN = {'pc': {'': (22, 12, 2), '_mittel': (15, 10, 1), '_fern': (11, 9, 0)}, 'mobil': {'': (17, 10, 1), '_mittel': (13, 9, 0), '_fern': (9, 8, 0)}}['mobil' if MOBIL else 'pc']; TRAND = (9, 7, 0) if MOBIL else (12, 9, 0); TWEIT = ((6, 7, 0), (4, 5, 0)) if MOBIL else ((8, 8, 0), (4, 6, 0))
STREIFEN = np.concatenate([FREI[z['y'] + 20:z['y'] + z['h'] - 20, z['x'] + 60:z['x'] + 700].reshape(-1, 3) for z in Z if z['art'] == 'tanne']).mean(0)
def laubbaum(n):
    B = {}; LISTEN = {}; import time
    t0 = time.time(); busch = n in BUESCHE; K = Krone(n, D['MH_' + n]['teile'], 'blueten' if n == 'Cherry' else 'laub', zlib.crc32(n.encode())); fl0 = sum(4 * np.pi * r.mean() ** 2 for _, r in K.E) * 0.55; K.mass = 0.50 if busch else (0.80 if 'Birch' in n else 1.0) * np.clip((fl0 / 95) ** 0.25, 0.8, 1.25)
    if K.mass < 0.99 or busch: K.F = Feld(K.E, K.rng)
    K.kf = np.full(3, 1.12) if K.art == 'blueten' else ALTM / np.array(MITTEL[K.art]) * float(os.environ.get('HELL', 1.10 if MOBIL else 1.0)) * (0.88 if busch else 1); kf0 = K.kf; K.dicht = huelle(K.F, 0.085 if busch else 0.16); rund = huelle(K.F, 0.085 if busch else 0.16, 0.05, False); viel = 1.0 if busch else np.clip((fl0 / 95) ** 0.5, 0.75, 1.5) / (K.mass ** 1.0); w = ''
    for st, (h, z, e, l) in ({'': RAND} if n.endswith('_rand') else BUSCH if busch else STUFEN).items():
        X = Netz(); F = st == '_fern' or n.endswith('_rand'); K.dach(X, *duenn(*(rund if F else K.dicht), int(h * viel)), ball=0.6 if F else 0.28); K.zweige(X, int(z * viel), e, l); vor = len(X.I)
        if F:   # Weitstufe und Horizont: eigene, noch sparsamere Hüllen auf angehängten Ecken
            t = [sum(map(len, X.I))]
            for hh, zz, ee, ll in WEIT: K.dach(X, *duenn(*rund, int(hh * viel * (0.45 if busch else 1))), ball=0.6); zz and K.zweige(X, int(zz * viel), ee, ll); t.append(sum(map(len, X.I)))
            P, N, U, C, I = X.fertig(); LISTEN['LW_' + n + st] = [I[t[0]:t[1]], I[t[1]:t[2]]]; B['LW_' + n + st] = (P, N, U, C, I[:t[0]]); w += f" {t[0]}+{t[1] - t[0]}+{t[2] - t[1]}"; continue
        B['LW_' + n + st] = X.fertig(); w += f" {len(B['LW_' + n + st][4])}"
    zeile = ' '.join(map(str, (n, len(K.E), 'Klumpen', 'Oberfläche %.0f' % fl0, 'Dreiecke', w, 'Farbe max %.2f' % max(b[3].max() for k, b in B.items() if k.startswith('LW_' + n)), '%.1f s' % (time.time() - t0))))
    return n, B, LISTEN, zeile
def nadelbaum(n):
    B = {}; LISTEN = {}
    rand = n.endswith('_rand'); K = Tanne(n, D['MH_' + n]['teile'], zlib.crc32(n.encode())); K.kf = ALTM / STREIFEN * float(os.environ.get('HELLT', 1.25)); kf0 = K.kf; w = ''; breit = float(np.clip(K.radius(K.y0 + 0.2 * (K.y1 - K.y0)) / 2.0, 1, 1.9)) ** 0.8
    for st, (q, a, f) in ({'': TRAND} if rand else TSTUFEN).items():
        X = Netz(); K.kleid(X, q, int(a * breit), f, n == 'GiantPine_3')
        if st == '_fern' or rand:
            t = [sum(map(len, X.I))]
            for qq, aa, ff in TWEIT: K.kleid(X, qq, int(aa * breit), ff, n == 'GiantPine_3'); t.append(sum(map(len, X.I)))
            P, N, U, C, I = X.fertig(); LISTEN['LW_' + n + st] = [I[t[0]:t[1]], I[t[1]:t[2]]]; B['LW_' + n + st] = (P, N, U, C, I[:t[0]]); w += f" {t[0]}+{t[1] - t[0]}+{t[2] - t[1]}"; continue
        B['LW_' + n + st] = X.fertig(); w += f" {len(B['LW_' + n + st][4])}"
    zeile = ' '.join(map(str, (n, 'Radius', K.radius(np.linspace(K.y0, K.y1, 5)).round(2).tolist(), 'Dreiecke', w)))
    return n, B, LISTEN, zeile
def einer(n): return nadelbaum(n) if n in TANNEN else laubbaum(n)
if __name__ == '__main__':
    from multiprocessing import get_context
    L = [n for n in BAEUME + BUESCHE + TANNEN if not NUR or n in NUR.split(',')]; B = {}
    with get_context('fork').Pool(2) as p:
        for n, b, l, z in p.imap(einer, L, 1): B.update(b); LISTEN.update(l); print(z, flush=True)
    schreibe(ziel, B); lauf = ziel[:-4]
    def liste(datei, stufe):   # _fern.bin (Weitstufe an dritter Stelle) und _horizont.bin
        kopf, dat, ab = [], [], 0
        for n, L in LISTEN.items(): l = L[stufe].ravel().astype(np.uint16); kopf.append([n, 0, len(B[n][0]), B[n][4].size] + ([-1, 0, -1, 0] if stufe == 0 else []) + [ab, len(l)]); dat.append(l.tobytes()); ab += len(l)
        k = json.dumps(kopf, separators=(',', ':')).encode(); k += b' ' * (-len(k) % 4); open(datei, 'wb').write(struct.pack('<I', len(k)) + k + b''.join(dat))
    liste(lauf + '_fern.bin', 0); liste(lauf + '_horizont.bin', 1)
