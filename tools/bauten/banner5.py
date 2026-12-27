# Banner der Schwarzen Festung neu malen (Ablauf in banner5.sh). Beim Backen bekam jedes Tuchfeld eine eigene Zufallshelligkeit (dem Stoff 'fahne' fehlte stueck=0), dunkle Felder sahen aus wie Löcher.
# Hier wird das Tuch mit derselben Malfunktion (fahne5 aus b5.py) sauber gemalt und bekommt im Atlas an freier Stelle ZOOM-mal so viele Bildpunkte je Richtung.
# python3 -I banner5.py <Ordner PC aus naht.mjs> <Ordner Brille aus naht.mjs> <feines Bild .avif> <ziel.avif> [ZOOM]
import sys, os, json, glob, ast, io, numpy as np; from PIL import Image, ImageDraw
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H_, '..', 'arena')); import zeichen as Z
PC, MO, FEIN, FZIEL = sys.argv[1:5]; ZOOM = float(sys.argv[5]) if len(sys.argv) > 5 else 2.5; G = 4096; RAND = 14
Q = ast.parse(open(os.path.join(H_, 'b5.py')).read()); U_ = dict(Z=Z, np=np, buntbild=lambda n, f: f); exec(compile(ast.Module([k for k in Q.body if isinstance(k, ast.FunctionDef) and k.name in ('spiegel', 'drachenwappen', 'fahne5')], []), 'b5', 'exec'), U_)
TUCH = U_['fahne5']([0.60, 0.045, 0.05], [0.94, 0.64, 0.22], U_['drachenwappen'], 'fahne5') * 255.0; TH, TB = TUCH.shape[:2]
def netze(o): roh = open(o + '/netz.bin', 'rb').read(); N = json.load(open(o + '/netz.json')); L = lambda q, k, t=np.float32: np.frombuffer(roh, t, q[1], q[0]).reshape(-1, k); return [(m['n'], L(m['P'], 3), L(m['U'], 2), L(m['I'], 1, np.uint32).reshape(-1, 3)) for m in N], N[0]['bild']
bildd = lambda o, i: glob.glob(f'{o}/bild{i}.*')[0]
NP, BF = netze(PC); NM, BM = netze(MO); A = np.asarray(Image.open(bildd(PC, BF)).convert('RGB')).astype(np.float32); assert A.shape[0] == G
# ---- Banner suchen: Stücke mit 56 Dreiecken und 5 × 8 Ecken
INS = {}
for n, P, U, I in NP:
    k = {}; v = np.array([k.setdefault((*np.round(U[i] * G * 2).astype(int), *np.round(P[i] * 500).astype(int)), i) for i in range(len(U))])
    def w(i):
        while v[i] != i: v[i] = v[v[i]]; i = v[i]
        return i
    for a, b, c in I: v[w(b)] = w(a); v[w(c)] = w(a)
    g = {}
    for t in I: g.setdefault(w(t[0]), []).append(t)
    for T in g.values():
        if not 28 <= len(T) <= 112: continue
        E = {}; [E.setdefault(tuple(np.round(U[i] * G * 2).astype(int)), i) for t in T for i in t]
        if not 24 <= len(E) <= 40: continue
        e = np.array(list(E.values())); u = U[e] * G; c = np.clip(U[np.array(T)].mean(1) * G, 0, G - 1).astype(int); f = A[c[:, 1], c[:, 0]]; rot = ((f[:, 0] > 2.2 * f[:, 1]) & (f[:, 0] > 2.0 * f[:, 2]) & (f[:, 1] < 70)).mean()
        sb = np.ptp(u, 0); if_ = max(sb) / max(min(sb), 1)
        if not (rot > 0.4 and 1.8 < if_ < 3.6 and min(sb) > 25): continue
        kasten = tuple(np.round(np.r_[u.min(0), u.max(0)], 1).tolist()); INS.setdefault(tuple(np.round(kasten).astype(int)), (n, kasten, P[e], u, [[list(E).index(tuple(np.round(U[i] * G * 2).astype(int))) for i in t] for t in T]))
print(len(INS), 'Bannerbilder:', [(a[0], [round(a[1][2] - a[1][0]), round(a[1][3] - a[1][1])]) for a in INS.values()])
# ---- freie Plätze: Dreiecke beider Modelle und alles, was im Bild nicht schwarz ist
g4 = G // 4; M = Image.new('L', (g4, g4)); d = ImageDraw.Draw(M)
for N in (NP, NM):
    for n, P, U, I in N: [d.polygon([tuple(t[:2]), tuple(t[2:4]), tuple(t[4:])], fill=255, outline=255) for t in np.unique(np.round(U[I].reshape(-1, 6) * g4 * 4), axis=0) / 4]
B = (np.asarray(M) > 0) | (np.asarray(Image.fromarray(A.astype(np.uint8)).resize((g4, g4), Image.BOX)).max(2) > 14)
def platz(b, h):
    C = np.pad(np.cumsum(np.cumsum(B, 0), 1), ((1, 0), (1, 0))); s = C[h:, b:] - C[:-h, b:] - C[h:, :-b] + C[:-h, :-b]; q = np.argwhere(s == 0); assert len(q), 'kein Platz'; return q[0]
aus = []; MUSTER = []; neu = np.zeros((G, G, 3), np.float32); deck = np.zeros((G, G), bool); SS = 4
for key, (n, k, P, u, T) in sorted(INS.items(), key=lambda x: (len(x[1][2]) != 40, -(x[1][1][2] - x[1][1][0]) * (x[1][1][3] - x[1][1][1]))):
    # Spalten quer (5), Zeilen von oben nach unten (8)
    b, h = k[2] - k[0], k[3] - k[1]; norm = (u - [k[0], k[1]]) / [b, h]
    if len(P) == 40:
        q = P[:, [0, 2]] - P[:, [0, 2]].mean(0); ax = np.linalg.svd(q, full_matrices=False)[2][0]; o = np.argsort(q @ ax); ij = np.zeros((40, 2))
        for i in range(5): s = o[i * 8:i * 8 + 8]; s = s[np.argsort(-P[s, 1])]; ij[s, 0] = i / 4; ij[s, 1] = np.arange(8) / 7
        MUSTER.append((h > b, norm, ij))
    else:   # verdeckte Dreiecke fehlen: Ecken über ein vollständiges Banner gleicher Lage zuordnen, oben ist oben
        best = None
        for hoch, n2, ij2 in MUSTER:
            n2 = n2 if hoch == (h > b) else n2[:, ::-1]
            for fl in ((0, 0), (1, 0), (0, 1), (1, 1)):
                e2 = np.abs(n2 - np.array(fl)); lage = norm
                for _ in range(25):   # Tuch liegt leicht schräg im Bild: Lage schrittweise anpassen
                    w2 = ((lage[:, None] - e2[None]) ** 2).sum(2); zi = w2.argmin(1); lage = np.c_[norm, np.ones(len(norm))] @ np.linalg.lstsq(np.c_[norm, np.ones(len(norm))], e2[zi], rcond=None)[0]
                w2 = ((lage[:, None] - e2[None]) ** 2).sum(2); z2 = ij2[w2.argmin(1)]; ob = np.corrcoef(z2[:, 1], P[:, 1])[0, 1]; guete = (w2.min(1).max(), z2, ob)
                if ob < -0.9 and len(set(map(tuple, z2.round(3).tolist()))) == len(z2) and (best is None or guete[0] < best[0]): best = guete
        if best is None: print('  ', n, 'ohne Vorlage', len(P)); continue
        ij = best[1]; print('  ', n, len(P), 'Ecken über Vorlage, größter Abstand %.3f' % best[0] ** 0.5)
    x0, y0 = k[0], k[1]; bb, hh = int(np.ceil(b * ZOOM)) + 2 * RAND, int(np.ceil(h * ZOOM)) + 2 * RAND
    y, x = platz(-(-bb // 4) + 1, -(-hh // 4) + 1); B[y:y - (-hh // 4) + 1, x:x - (-bb // 4) + 1] = True; nx, ny = x * 4 + RAND + 2, y * 4 + RAND + 2
    ue = (u - [x0, y0]) * ZOOM + RAND   # Lage im neuen Feld
    def male(sp, R_, TUCH=TUCH):   # R_: Überabtastung; liefert Farbe und Deckung
        F = np.zeros((hh * R_, bb * R_, 3), np.float32); D = np.zeros((hh * R_, bb * R_), bool); ST = ij * [TB, TH]; ST = np.c_[TB - ST[:, 0], ST[:, 1]] if sp else ST
        for t in T:
            p = ue[t] * R_; q_ = ST[t]; a, c = np.floor(p.min(0)).astype(int), np.ceil(p.max(0)).astype(int) + 1; X, Y = np.meshgrid(np.arange(a[0], c[0]) + .5, np.arange(a[1], c[1]) + .5); e = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
            if abs(e) < 1e-6: continue
            s = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / e; r = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / e; m = (s > -1e-3) & (r > -1e-3) & (s + r < 1.001); z = q_[0] + s[m][:, None] * (q_[1] - q_[0]) + r[m][:, None] * (q_[2] - q_[0]); zx, zy = np.clip(z[:, 0].astype(int), 0, TB - 1), np.clip(z[:, 1].astype(int), 0, TH - 1); F[a[1]:c[1], a[0]:c[0]][m] = TUCH[zy, zx]; D[a[1]:c[1], a[0]:c[0]][m] = True
        W = D.reshape(hh, R_, bb, R_).sum((1, 3)); return F.reshape(hh, R_, bb, R_, 3).sum((1, 3)) / np.maximum(W, 1)[..., None], W > 0
    alt = np.asarray(Image.fromarray(A[int(y0) - 6:int(y0 + h) + 8, int(x0) - 6:int(x0 + b) + 8].astype(np.uint8)).resize((int((int(b) + 14) * ZOOM), int((int(h) + 14) * ZOOM)), Image.BILINEAR)).astype(np.float32); g_ = []; ZEILE = np.zeros_like(TUCH); ZEILE[int(TH * 0.085):int(TH * 0.145), int(TB * 0.14):int(TB * 0.86)] = 255
    for sp in (0, 1):
        s0 = int(6 * ZOOM) - RAND; al = alt[max(0, s0):, max(0, s0):]; X_ = [q[max(0, -s0):, max(0, -s0):] for q in (*male(sp, 1), male(sp, 1, ZEILE)[0][..., 0] > 128)]; hz, bz = min(al.shape[0], X_[0].shape[0]), min(al.shape[1], X_[0].shape[1]); al = al[:hz, :bz]; f_, d_, r_ = [q[:hz, :bz] for q in X_]; z = lambda X: X[..., 1] / (X[..., 0] + 15); g_.append((np.corrcoef(z(al)[r_], z(f_)[r_])[0, 1], np.corrcoef(z(al)[d_], z(f_)[d_])[0, 1]))
    sp = int(g_[1][0] > g_[0][0]); F, D = male(sp, SS); print(' ', n, 'von', (round(x0), round(y0)), 'Platz', (int(nx), int(ny)), 'gespiegelt' if sp else 'gerade', 'Runen %.2f / %.2f, ganzes Bild %.2f' % (g_[0][0], g_[1][0], g_[sp][1]))
    if g_[sp][1] < 0.45: print('    kein Banner, bleibt wie es ist'); B[y:y - (-hh // 4) + 1, x:x - (-bb // 4) + 1] = False; continue
    for _ in range(RAND + 1):   # Saum nach außen ziehen
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): r = np.roll(D, (dy, dx), (0, 1)) & ~D; F[r] = np.roll(F, (dy, dx), (0, 1))[r]; D = D | r
    X, Y = nx - RAND, ny - RAND; neu[Y:Y + hh, X:X + bb][D] = F[D]; deck[Y:Y + hh, X:X + bb] |= D; aus.append(dict(alt=[v / G for v in k], neu=[float(nx) / G, float(ny) / G], zoom=ZOOM))
json.dump(aus, open(PC + '/banner.json', 'w')); json.dump(aus, open(MO + '/banner.json', 'w'))
def setze(im, farbe):   # farbe: Bild (G) oder feste Farbe
    k = im.size[0]; m = Image.fromarray((deck * 255).astype(np.uint8)).resize((k, k), Image.BOX); N_ = Image.fromarray(np.clip(np.round(farbe), 0, 255).astype(np.uint8)).resize((k, k), Image.BOX if k < G else Image.NEAREST) if isinstance(farbe, np.ndarray) else Image.new('RGB', (k, k), farbe); hart = m.point(lambda v: 255 if v > 200 else 0); return Image.composite(N_, im.convert('RGB'), hart)
def webp(im, f, alt):   # gleiche Güte wie vorher: Größe höchstens 3 % darüber
    lo, hi = 60, 95; z = os.path.getsize(alt) * 1.03
    while lo < hi:
        q = (lo + hi + 1) // 2; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=4); lo, hi = (q, hi) if b.tell() <= z else (lo, q - 1)
    im.save(f, 'WEBP', quality=lo, method=6); print(f, 'q', lo, os.path.getsize(alt), '→', os.path.getsize(f))
if os.environ.get('NURBILD'): Image.fromarray(np.clip(neu, 0, 255).astype(np.uint8)).save(PC + '/probe.png'); sys.exit()
info = json.load(open(PC + '/stoff.json'))
for o in () if os.environ.get('NURFEIN') else (PC, MO):
    for art, i in info.items():
        f = bildd(o, i); im = Image.open(f); feld = np.asarray(im.convert('RGB').resize((1024, 1024), Image.BOX)); m = np.asarray(Image.fromarray((deck * 255).astype(np.uint8)).resize((1024, 1024), Image.BOX)) > 128
        if art == 'farbe': webp(setze(im, neu), f'{o}/neu_farbe.webp', f)
        else: s = feld[m].astype(int); ziel = np.array([128, 128, 255] if art == 'relief' else [0, 0, 0]); print(o, art, 'am neuen Platz: Abweichung vom Leeren höchstens', np.abs(s - ziel).max()); (np.abs(s - ziel).max() > 14) and webp(setze(im, tuple(ziel.tolist())), f'{o}/neu_{art}.webp', f)
im = setze(Image.open(FEIN), neu); lo, hi = 40, 90; z = os.path.getsize(FEIN) * 1.35   # das Bild war schon einmal verlustbehaftet: etwas mehr Platz, damit nichts weicher wird
while lo < hi:
    q = (lo + hi + 1) // 2; b = io.BytesIO(); im.save(b, 'AVIF', quality=q, speed=7); lo, hi = (q, hi) if b.tell() <= z else (lo, q - 1)
im.save(FZIEL, 'AVIF', quality=lo, speed=4); print(FZIEL, im.size, 'q', lo, os.path.getsize(FEIN), '→', os.path.getsize(FZIEL))
