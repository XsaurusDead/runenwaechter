# Nahtausgleich: Wo zwei Bildinseln am Modell aneinanderstoßen, bekommen sie an der Kante dieselbe Farbe; der Unterschied läuft weich in die Fläche aus.
# python3 -I naht.py <Ordner aus naht.mjs> [schreiben]
import sys, json, numpy as np, time
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
Z = sys.argv[1]; SCHREIB = len(sys.argv) > 2; K = 25; T0 = time.time()
roh = open(Z + '/netz.bin', 'rb').read(); NETZ = json.load(open(Z + '/netz.json')); BILDER = sorted({m['bild'] for m in NETZ})
def lies(q, k, t=np.float32): return np.frombuffer(roh, t, q[1], q[0]).reshape(-1, k)
for bild in BILDER:
    im = Image.open(f'{Z}/bild{bild}.webp'); alpha = im.getchannel('A') if im.mode == 'RGBA' else None; A = np.asarray(im.convert('RGB')).astype(np.float32); H, W = A.shape[:2]
    # ---- Kanten: Schlüssel im Bild (UV auf 1/8 Bildpunkt) und im Raum (halber Millimeter)
    uvk = {}; UV = []
    def uvid(u):
        k = (round(float(u[0]) * W * 4), round(float(u[1]) * H * 4)); i = uvk.get(k)
        if i is None: i = uvk[k] = len(UV); UV.append((float(u[0]) * W, float(u[1]) * H))
        return i
    raum = {}; TRI = set(); ek = {}
    for mi, m in enumerate(NETZ):
        if m['bild'] != bild: continue
        P, N, U, I = lies(m['P'], 3), lies(m['N'], 3), lies(m['U'], 2), lies(m['I'], 1, np.uint32).reshape(-1, 3); ids = [uvid(u) for u in U]; pk = [tuple(np.round(p * 2000).astype(int)) for p in P]
        for a, b, c in I:
            t = (ids[a], ids[b], ids[c]); TRI.add(t)
            for p, q, r in ((a, b, c), (b, c, a), (c, a, b)):
                e = (ids[p], ids[q]); dreh = e[0] > e[1]; e = (e[1], e[0]) if dreh else e
                if e[0] == e[1]: continue
                ek.setdefault(e, []).append(ids[r]); pa, pb = pk[p], pk[q]; nn = N[p] + N[q]
                if pa == pb: continue
                vor = pa < pb; key = (mi, pa, pb) if vor else (mi, pb, pa); raum.setdefault(key, {}).setdefault((e, dreh == vor), nn / (np.linalg.norm(nn) + 1e-9))
    UV = np.array(UV); TRI = np.array(sorted(TRI)); print('Bild', bild, W, 'Ecken', len(UV), 'Dreiecke', len(TRI), 'Kanten', len(ek), round(time.time() - T0), 's')
    # ---- Inseln: Dreiecke, die im Bild zusammenhängen
    v = list(range(len(UV)))
    def w(i):
        while v[i] != i: v[i] = v[v[i]]; i = v[i]
        return i
    for a, b, c in TRI: v[w(b)] = w(a); v[w(c)] = w(a)
    insel = np.array([w(i) for i in range(len(UV))])
    # ---- Farben an den Kanten, ein halber Bildpunkt nach innen
    E = {}; paare = set()
    for key, d in raum.items():
        L = list(d.items())
        for i in range(len(L)):
            for j in range(i):
                (e, de), ne = L[i]; (f, df), nf = L[j]
                if e != f and float(ne @ nf) > 0.86 and (insel[e[0]] != insel[f[0]] or True): paare.add((min(e, f), max(e, f), de == df))
    def probe(e):
        q = E.get(e)
        if q is not None: return q
        a, b = UV[e[0]], UV[e[1]]; t = np.linspace(0.02, 0.98, K)[:, None]; p = a + (b - a) * t; m = UV[ek[e][0]]; n = np.array([-(b - a)[1], (b - a)[0]]); n /= np.linalg.norm(n) + 1e-9
        if n @ (m - a) < 0: n = -n
        q = p + n * 1.0; x, y = q[:, 0] - .5, q[:, 1] - .5; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - x0)[:, None], (y - y0)[:, None]; g = lambda X, Y: A[np.clip(Y, 0, H - 1), np.clip(X, 0, W - 1)]
        c = g(x0, y0) * (1 - fx) * (1 - fy) + g(x0 + 1, y0) * fx * (1 - fy) + g(x0, y0 + 1) * (1 - fx) * fy + g(x0 + 1, y0 + 1) * fx * fy; E[e] = q = (p, c, float(np.linalg.norm(b - a))); return q
    par = {}; dif = []
    def wu(k):
        while par.setdefault(k, k) != k: par[k] = par[par[k]]; k = par[k]
        return k
    zahl = kurz = stoff = 0
    for e, f, gl in paare:
        (p, c, l), (p2, c2, l2) = probe(e), probe(f)
        if min(l, l2) < 1.5: kurz += 1; continue
        c2 = c2 if gl else c2[::-1]; D = float(np.abs(c - c2).mean()); M = float(np.abs(c.mean(0) - c2.mean(0)).max())
        m1, m2 = c.mean(0), c2.mean(0); h1, h2 = m1.sum() + 20, m2.sum() + 20; ton = float(np.abs(m1 / h1 - m2 / h2).max())
        if M > 95 or ton > 0.055 or M > 40 and max(h1, h2) / min(h1, h2) > 2.1: stoff += 1; continue   # anderer Stoff: Fuge soll bleiben
        dif.append((D, l)); zahl += 1
        for k in range(K): par[wu((e, k))] = wu((f, k if gl else K - 1 - k))
    dif = np.array(dif) if dif else np.zeros((1, 2)); print('  Paare', len(paare), 'davon ausgeglichen', zahl, 'zu kurz', kurz, 'anderer Stoff', stoff, 'Inseln', len(set(insel)), 'mittlerer Sprung %.1f von 255, größte 10 %%: %.1f' % (np.average(dif[:, 0], weights=dif[:, 1] + 1e-6), np.percentile(dif[:, 0], 90)))
    grp = {}
    for k in list(par): grp.setdefault(wu(k), []).append(k)
    ziel = {}
    for g in grp.values():
        c = np.mean([E[e][1][k] for e, k in g], 0)
        for e, k in g: ziel[(e, k)] = c
    rand = {}   # Insel → Randpunkte (x, y, dr, dg, db, Gewicht)
    # Fugen und Muster bleiben scharf: Je lebhafter das Bild an der Kante, desto mehr wird nur die Helligkeit im Groben angeglichen
    je = {}; G_ = np.exp(-0.5 * ((np.arange(K)[:, None] - np.arange(K)[None]) / 5.0) ** 2)
    for (e, k), c in ziel.items(): je.setdefault(e, {})[k] = c
    for e, d in je.items():
        p, co, l = E[e]; ks = np.array(sorted(d)); D = np.array([d[k] for k in ks]) - co[ks]; g = G_[np.ix_(ks, ks)]; grob = g @ D / g.sum(1, keepdims=True); fein = min(1.0, max(0.0, (14 - float(co.std(0).max())) / 9)); D = grob + fein * (D - grob)
        rand.setdefault(insel[e[0]], []).extend((*p[k], *D[i], l / K) for i, k in enumerate(ks))
    # feste Ränder ohne Partner bleiben, wie sie sind (halbes Gewicht), sonst zöge die Änderung durch die ganze Insel
    if not SCHREIB: continue
    # ---- Besitzer jedes Bildpunkts: Dreiecke füllen, dann den Saum mitnehmen
    B = np.full((H, W), -1, np.int32)
    for a, b, c in TRI:
        if insel[a] not in rand: continue
        p = UV[[a, b, c]]; x0, y0 = np.floor(p.min(0) - 1).astype(int); x1, y1 = np.ceil(p.max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        u = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / d; vv = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; B[y0:y1, x0:x1][(u > -1e-4) & (vv > -1e-4) & (u + vv < 1.0001)] = insel[a]
    voll = np.zeros((H, W), bool)   # Inseln ohne Rand nicht überschreiben
    for a, b, c in TRI:
        if insel[a] in rand: continue
        p = UV[[a, b, c]]; x0, y0 = np.floor(p.min(0) - 1).astype(int); x1, y1 = np.ceil(p.max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        u = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / d; vv = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; voll[y0:y1, x0:x1][(u > -1e-4) & (vv > -1e-4) & (u + vv < 1.0001)] = True
    for _ in range(5 * W // 4096 + 2):
        frei = (B < 0) & ~voll
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): q = np.roll(B, (dy, dx), (0, 1)); m = frei & (q >= 0) & (B < 0); B[m] = q[m]
    print('  Flächen gefüllt', round(time.time() - T0), 's')
    ys, xs = np.nonzero(B >= 0); own = B[ys, xs]; o = np.argsort(own, kind='stable'); ys, xs, own = ys[o], xs[o], own[o]; gr = np.flatnonzero(np.diff(own)) + 1; st = np.concatenate([[0], gr]); en = np.concatenate([gr, [len(own)]]); O = A.copy()
    for s, e in zip(st, en):
        R = np.array(rand[own[s]], np.float32); kante = max(np.ptp(xs[s:e]), np.ptp(ys[s:e])) + 1; w0 = R[:, 5].sum() / (0.9 * kante) ** 2
        for c in range(s, e, 20000):
            f = min(e, c + 20000); X = xs[c:f, None] + .5 - R[None, :, 0]; Y = ys[c:f, None] + .5 - R[None, :, 1]; g = R[None, :, 5] / (X * X + Y * Y + 0.6) ** 1.25; k0 = R[:, 5].sum() / (0.9 * kante) ** 2.5; O[ys[c:f], xs[c:f]] += (g @ R[:, 2:5]) / (g.sum(1, keepdims=True) + k0)
    O = np.clip(np.round(O), 0, 255).astype(np.uint8); aus = Image.fromarray(O)
    if alpha is not None: aus.putalpha(alpha)
    aus.save(f'{Z}/bild{bild}_neu.png'); print('  fertig', round(time.time() - T0), 's, größte Änderung', int(np.abs(O.astype(int) - A).max()))
