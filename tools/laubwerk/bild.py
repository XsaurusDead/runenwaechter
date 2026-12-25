# Laubbild malen: Blätterdach, Blütendach, Zweige, Tannenzweige. Farbe (mal Eckfarbe), Höhe (für das Relief) und Maske der Zweige.
#   python3 bild.py <Ordner>   -> laub_farbe.png (2048²), laub_hoehe.npy, zweige.json (Umrisse der Zweige in Metern)
import numpy as np, sys, json; from PIL import Image; from scipy import ndimage as nd
aus = sys.argv[1]; G = 2048; Q = 1024; SS = 2; M = 341.33          # Bildpunkte je Meter im Endbild
WARM = np.array([1.05, 1.0, 0.80]); KALT = np.array([0.70, 0.86, 1.02])
class Blatt:   # Leinwand mit Überabtastung
    def __init__(s, w, h, grund=0.06):
        s.w, s.h = w * SS, h * SS; s.C = np.full((s.h, s.w, 3), grund, np.float32); s.H = np.zeros((s.h, s.w), np.float32); s.A = np.zeros((s.h, s.w), np.float32)
    def feld(s, x, y, w, l, breit, rand):   # Bildpunkte um ein Blatt: Koordinaten längs (0…1) und quer (−1…1)
        c, n = np.cos(w), np.sin(w); r = rand; e = np.array([[0, -breit], [0, breit], [l, -breit], [l, breit]]); E = np.stack([x + e[:, 0] * c - e[:, 1] * n, y + e[:, 0] * n + e[:, 1] * c], 1)
        x0, x1 = int(max(0, E[:, 0].min() - r)), int(min(s.w, E[:, 0].max() + r + 1)); y0, y1 = int(max(0, E[:, 1].min() - r)), int(min(s.h, E[:, 1].max() + r + 1))
        if x1 <= x0 or y1 <= y0: return None
        Y, X = np.mgrid[y0:y1, x0:x1].astype(np.float32); X -= x; Y -= y; return (slice(y0, y1), slice(x0, x1)), (X * c + Y * n) / l, (-X * n + Y * c) / breit
    def male(s, ort, m, F, hoch):   # m = Deckung 0…1, F = Farbe, hoch = Höhe
        m3 = m[..., None]; s.C[ort] = s.C[ort] * (1 - m3) + F * m3; s.H[ort] = np.where(m > 0.5, np.maximum(hoch, s.H[ort] * 0.2 + hoch * 0.8), s.H[ort]); s.A[ort] = np.maximum(s.A[ort], m)
    def schatten(s, x, y, w, l, breit, staerke, dx=5, dy=9):
        q = s.feld(x + dx * SS, y + dy * SS, w, l, breit * 1.25, 10 * SS)
        if q is None: return
        o, u, v = q; d = np.maximum(np.abs(v), np.abs(u - 0.5) * 2); m = np.clip((1.25 - d) / 0.6, 0, 1); m = m * m * (3 - 2 * m) * staerke; s.C[o] *= 1 - m[..., None]
    def blatt(s, x, y, w, l, hell, zs, rng, breit=0.38, schatten=0.45):   # ein Laubblatt mit Mittelrippe, Seitenadern und hellerer Hälfte
        b = l * breit; s.schatten(x, y, w, l, b, schatten); krumm = rng.uniform(-0.16, 0.16); q = s.feld(x, y, w, l, b * 1.3, 2)
        if q is None: return
        o, u, v = q; v = v * 1.3 - krumm * np.sin(np.clip(u, 0, 1) * np.pi) * 2; uu = np.clip(u, 1e-4, 1 - 1e-4); form = np.sin(np.pi * uu ** 0.72) ** 0.85 * (1 - 0.25 * uu); form = np.where((u <= 0) | (u >= 1), 0, form); form = form * (1 + 0.05 * np.sin(uu * 46))
        d = (form - np.abs(v)) * b; m = np.clip(d + 0.5, 0, 1) * (form > 0.03); r = np.clip(np.abs(v) / np.maximum(form, 1e-3), 0, 1)
        ader = np.exp(-((((uu * 6.5 - np.abs(v) * 1.1) % 1) - 0.5) / 0.10) ** 2) * np.clip(1 - r, 0, 1) * 0.16; rippe = np.exp(-(v * b / (1.5 * SS)) ** 2)
        L = hell * (0.80 + 0.24 * uu) * (1 + 0.13 * np.sign(v) * np.clip(r * 3, 0, 1)) * (1 - 0.26 * r ** 3) + ader * hell + rippe * hell * 0.34 * (1 - 0.6 * uu)
        t = np.clip((hell - 0.35) / 0.65, 0, 1); T = KALT * (1 - t) + WARM * t; F = L[..., None] * T * (1 + rng.uniform(-0.035, 0.035, 3)); s.male(o, m, F.astype(np.float32), zs + 0.05 * (1 - r) ** 0.7 + 0.03 * uu)
    def stiel(s, x0, y0, x1, y1, dick, hell, z):
        l = np.hypot(x1 - x0, y1 - y0); q = s.feld(x0, y0, np.arctan2(y1 - y0, x1 - x0), l, dick, 2)
        if q is None: return
        o, u, v = q; m = np.clip((1 - np.abs(v)) * dick + 0.5, 0, 1) * ((u >= 0) & (u <= 1)); F = np.array([0.62, 0.46, 0.34]) * hell * (1 - 0.5 * np.abs(v))[..., None]; s.male(o, m, F.astype(np.float32), z)
    def bluete(s, x, y, r, hell, z, rng):   # fünf Blütenblätter mit Kerbe, dunklere Mitte, Staubfäden
        w0 = rng.uniform(0, 7); s.schatten(x - r, y, 0, 2 * r, r, 0.26, 3, 6); fl = rng.uniform(0.62, 1.0); rot = rng.uniform(0, 7)
        q = s.feld(x - r, y, 0, 2 * r, r, 2)
        if q is None: return
        o, u, v = q; X = (u - 0.5) * 2; Y = v; c, n = np.cos(rot), np.sin(rot); X, Y = X * c + Y * n, (-X * n + Y * c) / fl; R = np.hypot(X, Y); W = np.arctan2(Y, X) + w0; k = np.cos(W * 5); f = 0.70 + 0.30 * np.abs(np.cos(W * 2.5)) ** 0.7; f = f - 0.12 * np.exp(-((np.abs(((W * 5 / (2 * np.pi)) % 1) - 0.0)) / 0.05) ** 2)
        m = np.clip((f - R) * r + 0.5, 0, 1); L = hell * (0.72 + 0.34 * np.clip(R, 0, 1)) * (0.93 + 0.07 * k) - 0.10 * np.exp(-((((W * 5 / (2 * np.pi)) % 1) - 0.5) / 0.06) ** 2) * (R > 0.2)
        F = np.repeat(L[..., None], 3, -1); mi = np.exp(-(R / 0.20) ** 2)[..., None]; F = F * (1 - mi * np.array([0.10, 0.62, 0.42])); st = (np.abs(R - 0.30) < 0.05) & (np.cos(W * 11) > 0.72); F = np.where(st[..., None], np.array([1.0, 0.86, 0.42]) * hell, F)
        F = F * np.array([1.0, 0.97, 0.98]); s.male(o, m, F.astype(np.float32), z + 0.05 * (1 - R).clip(0) )
    def nadeln(s, x0, y0, x1, y1, lang, hell, z, rng, dicht=2.1):   # Tannenzweig: Trieb mit Nadeln zu beiden Seiten
        l = np.hypot(x1 - x0, y1 - y0); w = np.arctan2(y1 - y0, x1 - x0); n = int(l / SS / dicht); s.stiel(x0, y0, x1, y1, 2.2 * SS, hell * 0.8, z)
        for t in rng.permutation(n):
            u = (t + rng.uniform(0, 1)) / n; se = 1 if t % 2 else -1; a = w + se * (0.95 - 0.35 * u) + rng.normal(0, 0.10); g = lang * (1 - 0.45 * u ** 3) * rng.uniform(0.85, 1.1); he = hell * rng.uniform(0.62, 1.12) * (0.8 + 0.3 * u)
            q = s.feld(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, a, g, 2.4 * SS, 2)
            if q is None: continue
            o, uu, v = q; f = np.where((uu < 0) | (uu > 1), 0, np.clip(1.0 - np.clip(uu, 0, 1) ** 3 * 0.9, 0, 1)); m = np.clip((f - np.abs(v)) * 2.4 * SS + 0.5, 0, 1); T = KALT * (1 - np.clip(he, 0, 1)) + WARM * np.clip(he, 0, 1); F = (he * (0.72 + 0.42 * uu) * (1 - 0.35 * v))[..., None] * T; s.male(o, m, F.astype(np.float32), z + 0.02)
    def fertig(s): return s.C.reshape(s.h // SS, SS, s.w // SS, SS, 3).mean((1, 3)), s.H.reshape(s.h // SS, SS, s.w // SS, SS).mean((1, 3)), s.A.reshape(s.h // SS, SS, s.w // SS, SS).mean((1, 3))
def zweig(B, x, y, w, l, hell, z, rng, breit=0.38):   # Zweig: Trieb, 7 bis 9 Blätter wechselständig, Spitzenblatt zuletzt; l = Länge samt Spitzenblatt
    e = lambda t: (x + np.cos(w) * l * t, y + np.sin(w) * l * t); B.stiel(*e(0), *e(0.66), 2.0 * SS, hell * 0.75, z); n = rng.integers(3, 5)
    for i in range(n):
        t = 0.04 + 0.52 * i / (n - 1 + 1e-6)
        for se in ((1, -1) if rng.random() < 0.5 else (-1, 1)): px, py = e(t + 0.05 * (se > 0)); B.blatt(px, py, w + se * (1.12 - 0.40 * i / n + rng.normal(0, 0.10)), l * (0.40 + 0.07 * np.sin(np.pi * (i + 0.6) / n)) * rng.uniform(0.92, 1.08), hell * rng.uniform(0.80, 1.10), z + 0.03 * i, rng, breit)
    B.blatt(*e(0.56), w + rng.normal(0, 0.12), l * 0.46, hell * 1.12, z + 0.16, rng, breit)
def dolde(B, x, y, r, hell, z, rng, n=None):   # Blütenbüschel
    n = n or rng.integers(9, 14); P = [(rng.normal(0, 0.42), rng.normal(0, 0.42)) for _ in range(n)]; P = [p for p in P if np.hypot(*p) < 0.80]; P.sort(key=lambda p: -np.hypot(*p))
    if rng.random() < 0.5: a = rng.uniform(0, 7); B.blatt(x + np.cos(a) * r * 0.5, y + np.sin(a) * r * 0.5, a, r * 0.75, hell * 0.62, z, rng, 0.36)
    for i, p in enumerate(P): B.bluete(x + p[0] * r, y + p[1] * r, r * rng.uniform(0.27, 0.34), min(1.12, hell * rng.uniform(0.88, 1.08) * (0.9 + 0.12 * i / n)), z + 0.02 * i, rng)
def dach(art, w, h, seed):   # geschlossenes Laub: Zweige in Schichten von tief und dunkel nach vorn und hell
    B = Blatt(w, h, 0.34 if art == 'blueten' else 0.05); rng = np.random.default_rng(seed); f = w * h / (M * M); m = M * SS
    for k, (dichte, hell, z) in enumerate(((11, 0.20, 0.0), (9, 0.34, 0.25), (7.5, 0.52, 0.5), (6, 0.74, 0.75), (3.6, 0.95, 1.0))):
        n = int(f * dichte); P = []; V = 0
        while len(P) < n and V < n * 60:
            V += 1; p = rng.uniform((-0.1 * m, -0.1 * m), (B.w + 0.1 * m, B.h + 0.1 * m)); 
            if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > (0.24 * m) ** 2 for q in P): P.append(p)
        for p in P:
            a = rng.uniform(0, 2 * np.pi); l = rng.uniform(0.58, 0.72) * m
            if art == 'laub': zweig(B, p[0] - np.cos(a) * l / 2, p[1] - np.sin(a) * l / 2, a, l, hell * rng.uniform(0.86, 1.12), z, rng)
            elif art == 'blueten': dolde(B, p[0], p[1], 0.25 * m, 0.78 + 0.27 * hell, z, rng)
    return B.fertig()
def umriss(A, w, h, n):   # Umriss der Zweigmaske mit n Ecken, in Bildpunkten
    from skimage import measure
    K = nd.binary_closing(np.pad(A > 0.5, 20), iterations=9)[20:-20, 20:-20]; K = nd.binary_fill_holes(K); K = nd.binary_erosion(K, iterations=1); l, z = nd.label(K); K = l == (np.bincount(l.ravel())[1:].argmax() + 1); C = max(measure.find_contours(np.pad(K, 1).astype(float), 0.5), key=len)[:, ::-1] - 1
    lo, hi = 0.5, 80
    for _ in range(30):
        t = (lo + hi) / 2; P = measure.approximate_polygon(C, t)
        if len(P) - 1 > n: lo = t
        else: hi = t
    return measure.approximate_polygon(C, hi)[:-1]
def rund(A, n):   # rundes Vieleck um die Blütendolde
    Y, X = np.nonzero(A > 0.5); m = np.array([X.mean(), Y.mean()]); d = np.stack([X, Y], 1) - m; w = np.arctan2(d[:, 1], d[:, 0]); r = np.hypot(*d.T); P = []
    for i in range(n): a = 2 * np.pi * (i + 0.5) / n; q = np.abs((w - a + np.pi) % (2 * np.pi) - np.pi) < np.pi / n; P.append(m + np.array([np.cos(a), np.sin(a)]) * np.percentile(r[q], 90) if q.any() else m)
    return np.array(P)
def ziehe(A, P, rng, weit=0, runden=700):
    from PIL import ImageDraw
    K = A > 0.5
    if weit: K = nd.binary_closing(np.pad(K, weit + 2), iterations=weit)[weit + 2:-weit - 2, weit + 2:-weit - 2]
    q = 4; k = K[::q, ::q].astype(np.float32); h, w = k.shape; P = np.array(P) / q; Y, X = np.mgrid[:h, :w]; r = np.hypot((X - w / 2) / (w / 2), (Y - h / 2) / (h / 2)) if not weit else np.zeros((h, w)); g = k * (0.8 + 2.2 * np.clip(r, 0, 1.2) ** 2)   # Blattspitzen zählen mehr: der Umriss soll gezackt sein
    def einfach(P):   # keine Kante schneidet eine andere
        n = len(P); kr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        return not any(kr(P[i], P[(i + 1) % n], P[j]) * kr(P[i], P[(i + 1) % n], P[(j + 1) % n]) < 0 and kr(P[j], P[(j + 1) % n], P[i]) * kr(P[j], P[(j + 1) % n], P[(i + 1) % n]) < 0 for i in range(n) for j in range(i + 2, n) if (j + 1) % n != i)
    def wert(P): im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([tuple(x) for x in P], fill=1); m = np.asarray(im) > 0; return (g * m).sum() - 0.95 * ((1 - k) * m).sum()
    b = wert(P); sch = w * 0.12
    for i in range(runden):
        N = P.copy(); j = rng.integers(len(P)); N[j] = np.clip(N[j] + rng.normal(0, sch * (1 - i / runden) + 0.6, 2), 0, (w - 1, h - 1)); v = wert(N)
        if v > b and einfach(N): P, b = N, v
    return (P * q).round(1).tolist()
if __name__ == '__main__':
    F = np.zeros((G, G, 3), np.float32); H = np.zeros((G, G), np.float32); Z = []
    c, h, _ = dach('laub', Q, Q, 5); F[:Q, :Q], H[:Q, :Q] = c, h; c, h, _ = dach('blueten', Q, Q, 9); F[:Q, Q:], H[:Q, Q:] = c, h
    N = 340; rng = np.random.default_rng(3); d = 0.92   # neun Zweige zu 340 Bildpunkten: sechs Laub, drei Blüten
    for i in range(9):
        B = Blatt(N, N, 0.0); l = (N - 16) * SS
        if i < 6: zweig(B, N / 2 * SS, 10 * SS, np.pi / 2, l * 0.97, 0.88, 0, rng, 0.36)
        else:
            for t, x in ((0.20, -0.17), (0.24, 0.19), (0.50, -0.16), (0.52, 0.20), (0.78, 0.0)): dolde(B, (N / 2 + x * N) * SS, t * N * SS, 0.27 * N * SS, 0.98, t, rng, 11)
        c, h, a = B.fertig(); x0, y0 = (i % 3) * N + 2, Q + (i // 3) * N + 2; qx, qy = int(rng.integers(0, Q - N)) + (Q if i > 5 else 0), int(rng.integers(0, Q - N)); c = c + (1 - a[..., None]) * F[qy:qy + N, qx:qx + N] * 0.72   # dahinter das Blätterdach, abgedunkelt
        F[y0:y0 + N, x0:x0 + N], H[y0:y0 + N, x0:x0 + N] = c, h; Z.append({'art': 'laub' if i < 6 else 'blueten', 'x': x0, 'y': y0, 'n': N, 'ecken': {str(k): ziehe(a, umriss(a, N, N, k), rng) if i < 6 else rund(a, k).round(1).tolist() for k in (4, 5, 6, 8, 11, 16)}})
    B = Blatt(Q, 280, 0.07)
    for hell in (0.28, 0.45, 0.66, 0.88):
        for _ in range(110): a = rng.normal(np.pi / 2, 0.5); x, y = rng.uniform(0, B.w), rng.uniform(-60 * SS, B.h); l = rng.uniform(90, 140) * SS; B.nadeln(x, y, x + np.cos(a) * l, y + np.sin(a) * l, 18 * SS, hell * rng.uniform(0.9, 1.1), hell, rng, 2.4)
    c, h, _ = B.fertig(); F[Q + 740:Q + 1020, Q:], H[Q + 740:Q + 1020, Q:] = c, h
    # Tannenzweige: vier lange Zweige zu 1024 × 180 und ein Stück dichtes Nadelkleid darunter
    for i in range(4):
        W_, H_ = Q, 180; B = Blatt(W_, H_, 0.0); y = H_ / 2 * SS; n = 23
        for t in range(n):
            u = t / n; lg = H_ * 0.56 * (1 - u ** 1.5) ** 0.8 * SS * rng.uniform(0.88, 1.05)
            for se in (1, -1): a = se * (0.95 - 0.28 * u); x0 = (12 + (W_ - 90) * u) * SS; B.nadeln(x0, y, x0 + np.cos(a) * lg / np.sin(abs(a)) * 0.92, y + np.sin(a) * lg / np.sin(abs(a)) * 0.80, 17 * SS, 0.66 + 0.22 * rng.random(), 0.1, rng)
        B.nadeln(4 * SS, y, (W_ - 14) * SS, y, 20 * SS, 0.98, 0.3, rng, 1.6); c, h, a = B.fertig(); x0, y0 = Q, Q + i * 184 + 2; c = c + (1 - a[..., None]) * F[Q + 790:Q + 790 + H_, Q:] * 0.62
        F[y0:y0 + H_, x0:x0 + W_], H[y0:y0 + H_, x0:x0 + W_] = c, h; Z.append({'art': 'tanne', 'x': x0, 'y': y0, 'n': W_, 'h': H_, 'ecken': {str(k): ziehe(a, umriss(a, W_, H_, k), rng, 14, 1200) for k in (4, 6, 9, 14, 22)}})
    for x0, y0, x1, y1 in ((Q, 0, G, Q), (0, Q + 2 * N, Q, G)): F[y0:y1, x0:x1] = np.clip(F[y0:y1, x0:x1], 0, 1.05) ** 0.62   # Blüten hell: das Rosa kommt aus der Eckfarbe
    F = np.clip(F, 0, 1.05) / 1.05; h = nd.gaussian_filter(H, 0.7) * 34; gx, gy = nd.sobel(h, 1) / 8, nd.sobel(h, 0) / 8; NN = np.stack([-gx, gy, np.ones_like(gx) * 1.6], -1); NN /= np.linalg.norm(NN, axis=-1, keepdims=True); Image.fromarray(((NN * 0.5 + 0.5) * 255).round().astype(np.uint8)).save(aus + '/laub_relief.png'); lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
    Image.fromarray((F * 255).round().astype(np.uint8)).save(aus + '/laub_farbe.png'); np.save(aus + '/laub_hoehe.npy', H.astype(np.float32)); mi = {'laub': lin(F[:Q, :Q]).mean((0, 1)).tolist(), 'blueten': lin(F[:Q, Q:]).mean((0, 1)).tolist(), 'nadeln': lin(F[Q + 740:Q + 1020, Q:]).mean((0, 1)).tolist()}
    json.dump({'zweige': Z, 'mittel': mi}, open(aus + '/zweige.json', 'w')); print(mi, [len(z['ecken']['8']) for z in Z if '8' in z['ecken']])
