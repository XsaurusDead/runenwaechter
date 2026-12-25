# Fernplatten fürs Dorf: Dachfelder, Eckquader und Turmkränze bestehen aus vielen einzelnen Steinen mit eigenem Platz im Farbbild. Die lassen sich nicht vereinfachen, ohne dass
# das Bild verschmiert. Deshalb bekommt jeder dieser Bausteine einige glatte Flächen mit einem eigenen kleinen Bild, senkrecht vom vollen Netz abgezeichnet und in eine Lücke
# des Farbbilds gelegt. platten.mjs hängt sie hinten an die Netze an, bildstufen.mjs nimmt sie über MEHR= als Kandidaten.
#   python3 platten.py <abzuzeichnende Teile.json> <deren Farbbild.png> <alle Netze des Kits.json> <Farbbild.png> <Reliefbild.png> <Leuchtbild.png> <Bildpunkte je m> <Streckung> <Ausgabe-Ordner>
#   Streckung: 1 = Bild bleibt quadratisch, 1.125 = unten kommt ein Achtel dazu (alle Bilder des Kits wachsen mit, platten.mjs rechnet die Bildlagen um)      (python3 mit bpy, numpy, Pillow)
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from plattenstrahl import *; from PIL import ImageDraw, ImageFilter
teile, pcbild, netze, farbe, relief, glut, DICHTE, HOCH, aus = sys.argv[1:10]; DICHTE, HOCH = float(DICHTE), float(HOCH); os.makedirs(aus, exist_ok=True)
K = lade(teile, pcbild); FA = np.asarray(Image.open(farbe).convert('RGB')).astype(np.float32).copy(); RE = np.asarray(Image.open(relief).convert('RGB').resize(FA.shape[1::-1], Image.LANCZOS)).astype(np.float32).copy(); G = FA.shape[0]; GH = round(G * HOCH); FA, RE = (np.concatenate([q, np.full((GH - G, G, 3), w, np.float32)]) for q, w in ((FA, (0, 0, 0)), (RE, (128, 128, 255))))
# ---- belegte Stellen des Farbbilds, mit Rand
M = Image.new('L', (G, GH)); Z = ImageDraw.Draw(M)
for n, l in json.load(open(netze)).items():
    for T in l:
        U = np.array(T['W']).reshape(-1, 5)[:, 3:] * G
        for t in np.array(T['I']).reshape(-1, 3): Z.polygon([tuple(U[k]) for k in t], fill=255, outline=255)
RAND = max(4, G // 512); M = M.filter(ImageFilter.MaxFilter(2 * RAND + 1)); BEL = np.asarray(M) > 0; print('belegt', BEL.mean().round(3))
def frei(h, w):   # erste freie Stelle für h × w
    S = np.pad(BEL.cumsum(0).cumsum(1), ((1, 0), (1, 0))); s = S[h:, w:] - S[:-h, w:] - S[h:, :-w] + S[:-h, :-w]; k = np.argwhere(s[::2, ::2] == 0); return None if not len(k) else tuple(k[0] * 2)
def fuelle(A, C):   # Lücken mit der nächsten Farbe schließen
    da = C > 0.3
    if not da.any(): return A
    while not da.all():
        S, Nz = np.zeros_like(A), np.zeros(da.shape)
        for d, x in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            r = np.roll(da, d, x).copy(); q = np.roll(A, d, x)
            if x == 0: r[0 if d > 0 else -1] = False
            else: r[:, 0 if d > 0 else -1] = False
            S += q * r[..., None]; Nz += r
        neu = ~da & (Nz > 0); A[neu] = S[neu] / Nz[neu][..., None]; da |= neu
    return A
E = 4   # so viele Bildpunkte Überstand je Seite, damit die kleinen Bildstufen nichts Fremdes hineinmischen
WARTE = []
def lege(F, N3):   # Bild und Relief (schon im Bezug rechts, oben, heraus) vormerken; gibt (rechts 0…1, oben 0…1) -> Platz, der erst beim Verteilen feststeht
    r = {'F': np.pad(F, ((E, E), (E, E), (0, 0)), 'edge'), 'N': np.pad(N3, ((E, E), (E, E), (0, 0)), 'edge'), 'h': F.shape[0], 'w': F.shape[1]}; WARTE.append(r); return lambda s, t: (r, s, t)
def lege_stuecke(F, N3, k):
    h = F.shape[0]; F, N3 = (np.pad(q, ((E, E), (E, E), (0, 0)), 'edge') for q in (F, N3)); g = [round(h * i / k) for i in range(k + 1)]; aus = []
    for i in range(k):   # i = 0 ist unten im Bild
        o, u = h - g[i + 1], h - g[i]; r = {'F': F[o:u + 2 * E], 'N': N3[o:u + 2 * E], 'h': u - o, 'w': F.shape[1] - 2 * E}; WARTE.append(r); aus.append(lambda s, t, r=r: (r, s, t))
    return aus
def verteile():   # große Bilder zuerst
    for r in sorted(WARTE, key=lambda r: -max(r['F'].shape[:2]) * 1000 - min(r['F'].shape[:2])):
        F, N3, h, w = r['F'], r['N'], r['h'], r['w']; dreh = False; p = frei(h + 2 * E, w + 2 * E)
        if p is None: p = frei(w + 2 * E, h + 2 * E); dreh = True
        if p is None: raise SystemExit(f'kein Platz für {h}×{w}, offen: ' + str([(q['h'], q['w']) for q in WARTE if 'uv' not in q]))
        if dreh: F = np.rot90(F); N3 = np.rot90(N3); N3 = np.stack([-N3[..., 1], N3[..., 0], N3[..., 2]], -1)
        y, x = p; H, W = F.shape[:2]; FA[y:y + H, x:x + W] = F; q = N3 / np.maximum(np.linalg.norm(N3, axis=2, keepdims=True), 1e-6); RE[y:y + H, x:x + W] = np.clip(q * 127.5 + 127.5, 0, 255); BEL[max(0, y - 2):y + H + 2, max(0, x - 2):x + W + 2] = True
        r['uv'] = (lambda s, t, x=x, y=y, h=h, w=w: ((x + E + (1 - t) * h) / G, (y + E + (1 - s) * w) / GH)) if dreh else (lambda s, t, x=x, y=y, h=h, w=w: ((x + E + s * w) / G, (y + E + (1 - t) * h) / GH))
class Netz:
    def __init__(s): s.P, s.N, s.U, s.I = [], [], [], []
    def viereck(s, e, n, u):   # e: vier Ecken gegen den Uhrzeiger, von n aus gesehen
        k = len(s.P); s.P += [list(map(float, q)) for q in e]; s.N += [list(map(float, n))] * 4; s.U += u; s.I += [k, k + 1, k + 2, k, k + 2, k + 3]
def bild(T, o, a, b, n, dichte=None, tief=1e9, weg=6.0, stuecke=0):
    la, lb = np.linalg.norm(a), np.linalg.norm(b); d = dichte or DICHTE; w, h = max(3, round(la * d)), max(3, round(lb * d)); F, R, _, C = T.zeichne(o, a, b, n, w, h, 2, weg, tief); N3 = np.stack([R @ (a / la), R @ (b / lb), R @ n], -1); N3[C <= 0] = (0, 0, 1); F, N3 = fuelle(F, C), fuelle(N3, C); return lege_stuecke(F, N3, stuecke) if stuecke else lege(F, N3)
def flaeche(X, T, o, a, b, n, dichte=None, tief=1e9, weg=6.0, um=None, L=None):   # ein Viereck mit eigenem Bild
    o, a, b, n = (np.array(q, float) for q in (o, a, b, n)); L = L or bild(T, o, a, b, n, dichte, tief, weg); X.viereck([o, o + a, o + a + b, o + b], n, [L(0, 0), L(1, 0), L(1, 1), L(0, 1)]); return L
X0 = np.array([1., 0, 0]); GEMEIN = {}   # Bilder, die sich Bausteine teilen: Unterseite und Ortgang für alle, Traufe und Giebelleiste je Dachart
def gemein(k, f):
    if k not in GEMEIN: GEMEIN[k] = f()
    return GEMEIN[k]
def dach(name):
    T = K[name]; P, I = T.P, T.I; A, B, C = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; N = np.cross(B - A, C - A); F = np.linalg.norm(N, axis=1); m = N[:, 1] > 0.3 * F; n = N[m].sum(0); n[0] = 0; n /= np.linalg.norm(n); v = np.array([0, n[2], -n[1]]) * np.sign(n[2]); a = X0
    u0, u1 = (-0.65, 0) if name.endswith('_L') else (0, 0.65) if name.endswith('_R') else (-1, 1); q = P @ v; v0, v1 = q.min(), q.max(); h = int((v1 - v0) * 40); Fz, _, Z1, C1 = T.zeichne(a * u0 + v * v0, a * (u1 - u0), v * (v1 - v0), n, 16, h, 1)
    z = np.array([np.percentile(Z1[k][C1[k] > 0], 60) if (C1[k] > 0).mean() > 0.6 else np.nan for k in range(h)])[::-1]; mitte = np.nanmedian(z); gut = np.where(np.abs(z - np.nan_to_num(np.interp(np.arange(h), np.where(~np.isnan(z))[0], z[~np.isnan(z)]))) < 1)[0]; gut = np.where(~np.isnan(z) & (z > mitte - 0.35))[0]; ya, yb = gut.min(), gut.max() + 1; va, vb = v0 + ya / h * (v1 - v0), v0 + yb / h * (v1 - v0)
    SEG = 4; st = np.linspace(va, vb, SEG + 1); zz = np.interp((st - v0) / (v1 - v0) * h, np.arange(h)[gut], z[gut]); zz = np.array([np.median(z[gut][np.abs(np.arange(h)[gut] / h * (v1 - v0) + v0 - s) < 0.35]) for s in st]); X = Netz()
    art = name.split('_')[2]; L0 = gemein(name, lambda: bild(T, a * u0 + v * va + n * zz.max(), a * (u1 - u0), v * (vb - va), n, stuecke=SEG)); sx = lambda s: s
    rand = 0.11 if name[-2:] in ('_L', '_R') else 0; e = lambda u, s, d: a * u + v * s + n * d; ua, ub = (u0 + rand, u1) if name.endswith('_L') else (u0, u1 - rand); f = lambda u: sx((u - u0) / (u1 - u0))
    for k in range(SEG): L = L0[k]; X.viereck([e(ua, st[k], zz[k]), e(ub, st[k], zz[k]), e(ub, st[k + 1], zz[k + 1]), e(ua, st[k + 1], zz[k + 1])], n, [L(f(ua), 0), L(f(ub), 0), L(f(ub), 1), L(f(ua), 1)])
    if rand:   # Leiste am Giebel: einmal je Dachart gezeichnet, rechts gespiegelt
        li = name.endswith('_L'); LL = gemein('leiste ' + art, lambda: bild(T, a * u0 + v * va + n * zz.max(), a * rand, v * (vb - va), n, stuecke=SEG)); ua, ub = (u0, u0 + rand) if li else (u1 - rand, u1); hoch = 0
        for k in range(SEG): L = LL[k]; X.viereck([e(ua, st[k], zz[k] + hoch), e(ub, st[k], zz[k] + hoch), e(ub, st[k + 1], zz[k + 1] + hoch), e(ua, st[k + 1], zz[k + 1] + hoch)], n, [L(0, 0), L(1, 0), L(1, 1), L(0, 1)] if li else [L(1, 0), L(0, 0), L(0, 1), L(1, 1)])
    # Unterseite (Schalung und Sparren), Traufkante, am Giebel die Kante des Ortgangs
    _, _, Z2, C2 = T.zeichne(a * u1 + v * va, -a * (u1 - u0), v * (vb - va), -n, 12, 60, 1); zi = min(zz.min() - 0.05, -np.percentile(Z2[C2 > 0], 35)); print(name, 'n', n.round(3), 'v', round(va, 2), round(vb, 2), 'z', zz.round(3), 'innen', round(zi, 3))
    br = (u1 - u0) / 2; LI = gemein('innen', lambda: bild(T, a * u1 + v * va + n * zi, -a * (u1 - u0), v * (vb - va), -n, DICHTE / 2)); LT = gemein('traufe ' + art, lambda: bild(T, a * u0 + v * va + n * zi, a * (u1 - u0), n * (zz[0] - zi), -v, tief=0.4))
    dick = 0.13; e = lambda u, k: a * u + v * st[k] + n * (zz[k] - dick)
    for k in range(SEG): X.viereck([e(u1, k), e(u0, k), e(u0, k + 1), e(u1, k + 1)], -n, [LI(0, k / SEG), LI(br, k / SEG), LI(br, (k + 1) / SEG), LI(0, (k + 1) / SEG)])
    zi = zz[0] - dick
    flaeche(X, T, a * u0 + v * va + n * zi, a * (u1 - u0), n * (zz[0] - zi), -v, L=lambda s, t: LT(s * br, t))
    if name[-2:] in ('_L', '_R'):
        s = -1 if name.endswith('_L') else 1; u = u0 if s < 0 else u1; # Ortgang: für jedes Stück der geschwungenen Linie ein gerader Streifen
        LO = gemein('ortgang' + ('' if art != 'Reet' else ' Reet'), lambda: [bild(T, a * u + v * st[k] + n * (zz[k] - dick), v * (st[k + 1] - st[k]) + n * (zz[k + 1] - zz[k]), n * dick, a * s, tief=0.4) for k in range(SEG)])
        for k in range(SEG): e = lambda j, h: a * u + v * st[j] + n * (zz[j] - dick + h); q = [(e(k, 0), LO[k](0, 0)), (e(k + 1, 0), LO[k](1, 0)), (e(k + 1, dick), LO[k](1, 1)), (e(k, dick), LO[k](0, 1))]; q = q if s < 0 else q[::-1]; X.viereck([x[0] for x in q], a * s, [x[1] for x in q])
    return X
def ecke(name):   # Eckquader: abwechselnd lange und kurze Steine, zwei Ansichtsseiten
    T = K[name]; lo, hi = T.P.min(0), T.P.max(0); X = Netz(); g = hi - lo; hb = 400
    for (a, n, o) in ((np.array([1., 0, 0]), np.array([0, 0, 1.]), np.array([lo[0], lo[1], hi[2]])), (np.array([0, 0, -1.]), np.array([1., 0, 0]), np.array([hi[0], lo[1], hi[2]]))):
        w = g[0] if a[0] else g[2]; b = np.array([0, g[1], 0]); _, _, _, C = T.zeichne(o, a * w, b, n, 40, hb, 1, tief=0.12); C = C[::-1] > 0; L = bild(T, o, a * w, b, n, tief=0.12); fern = C[:, 4:12].mean(1) > 0.5 if a[0] else C[:, 28:36].mean(1) > 0.5; k = 0
        while k < hb:
            e = k
            while e < hb and fern[e] == fern[k]: e += 1
            if e - k > 6:
                z = C[k + (e - k) // 4:e - (e - k) // 4].mean(0) > 0.5; x = np.where(z)[0]
                if len(x): s0, s1, t0, t1 = x.min() / 40, (x.max() + 1) / 40, k / hb, e / hb; p = lambda s, t: o - n * 0.012 + a * w * s + b * t; X.viereck([p(s0, t0), p(s1, t0), p(s1, t1), p(s0, t1)], n, [L(s0, t0), L(s1, t0), L(s1, t1), L(s0, t1)])
            k = e
    return X
def kasten(X, T, lo, hi, seiten, tief=0.3):
    lo, hi = np.array(lo, float), np.array(hi, float); g = hi - lo; x, y, z = np.eye(3); f = {'+z': (lo + z * g[2], x * g[0], y * g[1], z), '-z': (lo + x * g[0], -x * g[0], y * g[1], -z), '+x': (hi - y * g[1], -z * g[2], y * g[1], x), '-x': (lo.copy(), z * g[2], y * g[1], -x), '+y': (lo + y * g[1] + z * g[2], x * g[0], -z * g[2], y), '-y': (lo.copy(), x * g[0], z * g[2], -y)}
    for s in seiten.split(): o, a, b, n = f[s]; flaeche(X, T, o, a, b, n, tief=tief, weg=0.03)
def kranz(name):   # Brüstung, Balken und Kragsteine des Umgangs
    T = K[name]; X = Netz(); lo, hi = T.P.min(0), T.P.max(0); kasten(X, T, (lo[0], 0.19, 0.25), (hi[0], 0.50, 0.345), '+z -z +y', 0.12); kasten(X, T, (lo[0], -0.01, -0.03), (hi[0], 0.19, 0.375), '+z -z +y -y', 0.12)
    # Kragsteine: Lage aus dem Bild von vorn
    _, _, _, C = T.zeichne([lo[0], -0.45, hi[2]], [hi[0] - lo[0], 0, 0], [0, 0.05, 0], [0, 0, 1], 400, 1, 3); c = C[0] > 0.5; k = 0; L = None
    while k < 400:
        e = k
        while e < 400 and c[e] == c[k]: e += 1
        if c[k] and e - k > 6:
            x0, x1 = lo[0] + k / 400 * (hi[0] - lo[0]), lo[0] + e / 400 * (hi[0] - lo[0]); m, br = (x0 + x1) / 2, 0.115; A = np.array([m - br, -0.66, 0.10]); B = np.array([m - br, -0.01, 0.35]); w = np.array([2 * br, 0, 0]); sch = B - A; nn = np.cross([1, 0, 0], sch); nn /= np.linalg.norm(nn)
            if L is None: V = bild(T, A, w, sch, nn, tief=0.3, weg=0.12); S2 = bild(T, [m + br, -0.66, 0.35], [0, 0, -0.40], [0, 0.65, 0], [1, 0, 0], tief=0.1, weg=0.05); L = (V, S2)
            V, S2 = L; X.viereck([A, A + w, B + w, B], nn, [V(0, 0), V(1, 0), V(1, 1), V(0, 1)])
            for s in (1, -1):
                q = [np.array([m + s * br, yy, zz]) for yy, zz in ((-0.66, 0.10), (-0.66, -0.05), (-0.01, -0.05), (-0.01, 0.35))]; uv = [S2((0.35 - zz) / 0.40, (yy + 0.66) / 0.65) for yy, zz in ((-0.66, 0.10), (-0.66, -0.05), (-0.01, -0.05), (-0.01, 0.35))]; X.viereck(q if s > 0 else q[::-1], (s, 0, 0), uv if s > 0 else uv[::-1])
        k = e
    return X
if __name__ == '__main__':
    out = {}
    for n in sorted(K, key=lambda n: (n.count('_'), n)):
        if n.startswith('NH_D_') and n != 'NH_D_Schuppe_T': out[n] = dach(n)
        elif n == 'NH_S_Ecke': out[n] = ecke(n)
        elif n == 'NH_T_Kranz': out[n] = kranz(n)
    print(len(WARTE), 'Bilder', sum(r['F'].shape[0] * r['F'].shape[1] for r in WARTE) / G / G); verteile()
    json.dump({'hoch': HOCH, 'teile': {n: {'P': X.P, 'N': X.N, 'U': [r['uv'](a, b) for r, a, b in X.U], 'I': X.I} for n, X in out.items()}}, open(aus + '/platten.json', 'w')); byte = lambda A: Image.fromarray(np.clip(A, 0, 255).astype(np.uint8))
    byte(FA).save(aus + '/farbe.webp', quality=88, method=6); byte(RE).resize((G // 2, GH // 2), Image.LANCZOS).save(aus + '/relief.webp', quality=96, method=6, use_sharp_yuv=True); g = Image.open(glut).convert('RGB'); L = Image.new('RGB', (g.width, round(g.height * HOCH))); L.paste(g, (0, 0)); L.save(aus + '/glut.webp', quality=88, method=6)
    byte(FA).save(aus + '/farbe.png'); print({n: len(X.I) // 3 for n, X in out.items()}, 'belegt', BEL.mean().round(3), {f: os.path.getsize(aus + '/' + f) // 1024 for f in ('farbe.webp', 'relief.webp', 'glut.webp')}, 'KB')
