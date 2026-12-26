# Eichbart Schritt 2: Bilder malen (Farbe, Relief, Glut). malen.py <Stufe> <Größe>
import time, sys, pickle, numpy as np; from feld import *; from teile import *; from PIL import Image
st = int(sys.argv[1]); d = pickle.load(open('../aus/bau%d.pkl' % st, 'rb')); GR = int(sys.argv[2]) if len(sys.argv) > 2 else d['GR']; t0 = time.time(); sag = lambda *a: print(round(time.time() - t0, 1), *a, flush=True)
F, B, Tk, tl, K, Ki, Sc, Ba, H, HG, G, Kr, Ge = pickle.load(open('../aus/felder.pkl', 'rb')); felder = dict(Glieder=F, RumpfL=F, RumpfR=F, Kopf=K, Kiefer=Ki, Schnauz=Sc, Bart=Ba, Hand=H, Geweih=G, Kranz=Kr); netze = d['netze']; sag('geladen')
# ---- Dreiecke in das Bild zeichnen: je Bildpunkt Netz, Dreieck, Anteile
NR = np.full((GR, GR), -1, np.int32); TR = np.zeros((GR, GR), np.int32); W1 = np.zeros((GR, GR), np.float32); W2 = W1.copy()
def zeichne(nr, uv, f):
    P = uv[f] * GR - 0.5; lo = np.maximum(np.floor(P.min(1)).astype(int), 0); hi = np.minimum(np.ceil(P.max(1)).astype(int), GR - 1); e1, e2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    for i in range(len(f)):
        if abs(det[i]) < 1e-9: continue
        x = np.arange(lo[i, 0], hi[i, 0] + 1) - P[i, 0, 0]; y = (np.arange(lo[i, 1], hi[i, 1] + 1) - P[i, 0, 1])[:, None]; a = (x * e2[i, 1] - y * e2[i, 0]) / det[i]; b = (y * e1[i, 0] - x * e1[i, 1]) / det[i]; m = (a >= -0.002) & (b >= -0.002) & (a + b <= 1.002)
        if m.any(): s = (slice(lo[i, 1], hi[i, 1] + 1), slice(lo[i, 0], hi[i, 0] + 1)); NR[s][m] = nr; TR[s][m] = i; W1[s][m] = a[m]; W2[s][m] = b[m]
eigen = [(i, m) for i, m in enumerate(netze) if not m.get('gleich')]
for i, m in eigen: zeichne(i, m['uv'], m['f'])
ja = NR >= 0; Y, X = np.nonzero(ja); nr, tr, w1, w2 = NR[ja], TR[ja], W1[ja], W2[ja]; w0 = 1 - w1 - w2; N_ = len(nr); sag('Punkte', N_, round(N_ / GR ** 2, 3))
pos = np.zeros((N_, 3), np.float32); nn = pos.copy(); q = pos.copy(); tu = pos.copy(); tv = pos.copy(); sto = np.zeros(N_, np.int8); wo = {}; pxm = np.ones(N_, np.float32)
for i, m in eigen:
    w = np.nonzero(nr == i)[0]; t = m['f'][tr[w]]; mix = lambda a: a[t[:, 0]] * w0[w, None] + a[t[:, 1]] * w1[w, None] + a[t[:, 2]] * w2[w, None]; pos[w] = mix(m['v']); nn[w] = norm(mix(m['n'])); q[w] = mix(m['q']); sto[w] = m['stoff']; wo.setdefault(m['name'], w); a = m['v'][m['f']]; u = m['uv'][m['f']] * GR; e1, e2, d1, d2 = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0], u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; de = d1[:, :1] * d2[:, 1:] - d1[:, 1:] * d2[:, :1]; de = np.where(abs(de) < 1e-9, 1e-9, de)
    pu, pv = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / de, (e2 * d1[:, :1] - e1 * d2[:, :1]) / de; fn = norm(np.cross(e1, e2)); gu, gv = np.cross(pv, fn), np.cross(fn, pu); s = np.sign((gu * pu).sum(-1, keepdims=True)); gu, gv = gu * s, gv * s; tu[w], tv[w] = norm(gu)[tr[w]], norm(gv)[tr[w]]; pxm[w] = 1 / np.maximum(np.sqrt(lang(np.cross(pu, pv))), 1e-5)[tr[w]]
# ---- auf die feine Oberfläche ziehen
fein = nn.copy(); cav = np.zeros(N_, np.float32); hoch = cav.copy()
for i, m in eigen:
    Fe = felder.get(m['name'])
    if Fe is None: continue
    w = np.nonzero(nr == i)[0]; p0, n0 = pos[w], nn[w]; t = np.zeros(len(w), np.float32)
    for _ in range(5): t = np.clip(t - np.clip(Fe.wert(p0 + n0 * t[:, None]), -0.05, 0.05) * 0.9, -0.12, 0.12)
    ok = abs(Fe.wert(p0 + n0 * t[:, None])) < 0.02; p1 = np.where(ok[:, None], p0 + n0 * t[:, None], Fe.auf(p0, None, 4)); g = Fe.grad(p1, None, Fe.h * 0.8); gut = (g * n0).sum(-1) > 0.05; g = np.where(gut[:, None], g, n0); fein[w] = g; hoch[w] = t; pos[w] = np.where(gut[:, None], p1, p0)
    if not hasattr(Fe, 'weichD'): Fe.weichD = [ndi.gaussian_filter(np.clip(Fe.D, -0.25, 0.25), s / Fe.h) for s in (0.022, 0.055)]
    cav[w] = Fe.wert(p1, Fe.weichD[0]) / 0.018 * 0.5 + Fe.wert(p1, Fe.weichD[1]) / 0.04 * 0.5
cav = np.clip(cav, -1.5, 1.5); sag('fein')
# ---- Umgebungsschatten: alles zusammen in ein grobes Feld
h = 0.04; lo = A(-4.0, -0.2, -2.2); n = np.ceil((A(4.0, 8.2, 2.5) - lo) / h).astype(int); voll = np.zeros(n, bool); g = np.stack(np.meshgrid(*[lo[i] + h * np.arange(n[i]) for i in range(3)], indexing='ij'), -1)
for name, Fe in (('L', F), ('K', K), ('Ki', Ki), ('S', Sc), ('B', Ba), ('H', H), ('G', G), ('Kr', Kr)):
    a = np.maximum(np.floor((Fe.lo - lo) / h).astype(int), 0); b = np.minimum(np.ceil((Fe.lo + Fe.h * Fe.n - lo) / h).astype(int), n); s = tuple(slice(x, y) for x, y in zip(a, b)); r = Fe.wert(g[s]) < 0; voll[s] |= r
    if name in ('H', 'G'): voll[::-1][:, s[1], s[2]][s[0]] |= r
R = np.random.default_rng(3)
for m in netze:
    if m['name'] in felder or m['stoff'] in (AUGE, LICHT): continue
    a = m['v'][m['f']]; fl = lang(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])) / 2; k = np.repeat(np.arange(len(fl)), np.minimum(np.ceil(fl / (h * h) * 3).astype(int), 400)); x, y = R.random((2, len(k), 1)); x, y = np.where(x + y > 1, 1 - x, x), np.where(x + y > 1, 1 - y, y); p = a[k, 0] + (a[k, 1] - a[k, 0]) * x + (a[k, 2] - a[k, 0]) * y
    for s in ((1, -1) if m['spiegel'] else (1,)): j = np.clip(np.round((p * A(s, 1, 1) - lo) / h).astype(int), 0, n - 1); voll[tuple(j.T)] = True
ED = (ndi.distance_transform_edt(~voll) * h).astype(np.float32); hol = lambda p: ndi.map_coordinates(ED, ((p - lo) / h).T, order=1, mode='nearest'); no = norm(nn * 0.75 + fein * 0.25); ao = np.zeros(N_, np.float32)
for dd, ww in ((0.08, 0.14), (0.16, 0.22), (0.32, 0.3), (0.62, 0.34)): ao += ww * np.clip(hol(pos + no * dd) / (dd * 0.92), 0, 1)
ao = np.clip(ao, 0, 1) ** 1.25; sag('Schatten')
# ---- Farbe
C = np.zeros((N_, 3), np.float32); E = np.zeros((N_, 3), np.float32); hh = np.zeros(N_, np.float32)   # hh: Zusatzhöhe in Metern
c3 = lambda *v: np.array(v, np.float32)
def mi(a, b, t): t = np.asarray(t, np.float32); return a + (b - a) * (t[..., None] if t.ndim else t)
def rampe(t, *st_):
    t = np.asarray(t); r = np.zeros((len(t), 3), np.float32) + st_[0][1]
    for (a, x), (b, y) in zip(st_, st_[1:]): r = np.where((t >= a)[:, None], mi(x, y, np.clip((t - a) / (b - a), 0, 1)), r)
    return r
def faser(p, ax, k, l):   # Rauschen, entlang der Achse gestreckt
    return fbm(np.stack([p[:, i] * (l if i == ax else k) for i in range(3)], -1), 3)
def rinde(w, ton=(1, 1, 1), grau=0.0, moos=1.0, saft=0.0):
    p, n_, c, a = pos[w], fein[w], cav[w], ao[w]; f1 = faser(p + 0.05 * rausch(p * 3)[:, None], 1, 17, 3.2); f2 = faser(p + 9, 1, 46, 8); gr = fbm(p * 1.3 + 4, 3); t = 0.47 + 0.2 * c + 0.17 * f1 + 0.1 * f2 + 0.09 * gr
    x = rampe(t, (0.0, c3(.12, .07, .045)), (0.25, c3(.27, .165, .1)), (0.48, c3(.47, .315, .19)), (0.68, c3(.63, .46, .29)), (0.9, c3(.79, .63, .42)), (1.1, c3(.9, .77, .56)))
    x = mi(x, x * c3(1.08, .88, .74), weich(0.12, 0.5, gr) * 0.5); x = mi(x, x.mean(1, keepdims=True) * c3(1.02, 1.0, .93), weich(0.05, 0.5, -gr) * 0.55 + grau); riss = 1 - weich(0.0, 0.16, abs(faser(p + 3, 1, 13, 2.2))); riss *= weich(-0.3, 0.3, fbm(p * 2.1, 2)); x = mi(x, x * 0.42, riss * 0.75); hh[w] += 0.0035 * f1 + 0.0022 * f2 - 0.006 * riss
    if moos:   # Moos auf allem, was nach oben zeigt, und an den Füßen
        m = weich(0.36, 0.78, n_[:, 1] * 0.75 + 0.5 * fbm(p * 2.3 + 7, 3) + 0.26 * weich(3.8, 5.2, p[:, 1]) + 0.28 * weich(1.0, 0.1, p[:, 1])) * moos; kl = fbm(p * 21, 3); y = rampe(0.5 + 0.55 * kl + 0.16 * c + 0.15 * n_[:, 1], (0.05, c3(.05, .11, .025)), (0.4, c3(.155, .28, .055)), (0.7, c3(.31, .46, .1)), (1.0, c3(.55, .66, .2))); x = mi(x, y, m); hh[w] += m * (0.01 * kl + 0.006)
    if saft is not None and np.ndim(saft):   # leuchtende Saftadern in den tiefen Rillen
        s = weich(-0.15, -0.85, c + 0.28 * fbm(p * 5, 2)) * saft; x = mi(x, c3(.55, .9, .16), s * 0.85); E[w] += c3(.5, 1.0, .12) * (s ** 1.3)[:, None] * 0.95; nah = weich(0.35, -0.7, c) * saft * 0.22; E[w] += c3(.3, .7, .06) * nah[:, None]
    C[w] = x * np.asarray(ton, np.float32)
herz = A(0, 3.34, 1.0)
for name in ('Glieder', 'RumpfL', 'RumpfR'):
    w = np.nonzero(np.isin(nr, [i for i, m in eigen if m['name'] == name]))[0]; p = pos[w]; dh = lang((p - herz) * A(1, 0.8, 1)); arm = lang(p - (A(2.74, 2.7, 0.25))) ; s = 1.0 * weich(1.75, 0.35, dh) * (p[:, 2] > 0.1) + 0.75 * weich(0.75, 0.2, abs(p[:, 1] - 1.75)) * weich(1.9, 2.3, p[:, 0]) + 0.5 * weich(0.5, 0.0, p[:, 1]) * weich(-0.2, 0.3, fbm(p * 1.7, 2)); rinde(w, saft=np.clip(s, 0, 1))
def tupfer(p, P, r0, r1): return weich(r1, r0, np.min([lang(p - np.asarray(x, np.float32)) for x in P], 0))   # 1 nahe an einem der Punkte
w = wo['Kopf']; p = pos[w]; so = np.min([lang((p - A(s * 0.36, 5.3, 1.62)) / A(1, 0.8, 1)) for s in (-1, 1)], 0); rinde(w, (1.06, 1.02, 0.98), moos=0.75, saft=0.95 * weich(0.42, 0.24, so) * (p[:, 2] > 1.3)); C[w] = mi(C[w], c3(.035, .03, .015), weich(0.3, 0.2, so) * 0.85); inn = weich(0.05, -0.05, lang((p - A(0, 4.7, 1.55)) / A(0.47, 0.22, 0.54)) - 1.0); C[w] = mi(C[w], c3(.10, .022, .018), inn * 0.9)
z = weich(4.9, 4.82, p[:, 1]) * weich(0.09, 0.05, np.min([abs(p[:, 0] - x) for x in (-0.33, -0.17, 0.02, 0.2, 0.36)], 0)) * (p[:, 2] > 1.5) * (p[:, 2] < 1.9); C[w] = mi(C[w], c3(.86, .78, .55), z * 0.9)
w = wo['Kiefer']; p = pos[w]; rinde(w, (1.02, 0.98, 0.95), moos=0.4); inn = weich(0.02, -0.06, lang((p - A(0, 4.88, 1.42)) / A(0.41, 0.18, 0.51)) - 1.0) ; C[w] = mi(C[w], c3(.12, .025, .02), inn); k = np.vstack([spline([(s * 0.4, 4.68, 1.76), (s * 0.52, 4.82, 1.9), (s * 0.6, 4.96, 1.95), (s * 0.62, 5.09, 1.9)], 12)[2:] for s in (-1, 1)]); z = tupfer(p, k, 0.1, 0.125) * weich(4.72, 4.8, p[:, 1]); z2 = tupfer(p, [(s * x, 4.86, 1.88) for s in (-1, 1) for x in (0.09, 0.22)], 0.07, 0.1) * weich(4.77, 4.82, p[:, 1]); z = np.maximum(z, z2); C[w] = mi(C[w], rampe(p[:, 1], (4.75, c3(.42, .27, .13)), (4.95, c3(.8, .68, .43)), (5.2, c3(.97, .92, .74))) * (1 + 0.12 * faser(p, 1, 40, 5))[:, None], z)
w = wo['Hand']; p = pos[w]; rinde(w, (0.98, 0.96, 0.94), moos=0.35, saft=0.8 * weich(1.95, 1.3, p[:, 1]) * weich(0.1, 0.45, fbm(p * 1.1 + 2, 2) + 0.35)); sp_ = [HG[i][-1] for i in range(4)] + [HG['D'][-1]]; z = tupfer(p, sp_, 0.12, 0.19); C[w] = mi(C[w], rampe(0.5 + 0.4 * cav[w] + 0.2 * faser(p, 0, 9, 9), (0, c3(.3, .2, .1)), (0.5, c3(.72, .6, .38)), (1, c3(.95, .88, .66))), z)
for name in ('Schnauz', 'Bart'):   # Bart aus Flechten und Wurzelfasern: innen dunkel, Spitzen golden
    w = wo[name]; p = pos[w]; f1 = faser(p + 0.08 * rausch(p * 2.5)[:, None], 1, 30, 3.0); f2 = faser(p + 5, 1, 75, 9); u = weich(4.75, 3.55, p[:, 1]) if name == 'Bart' else weich(4.9, 3.8, p[:, 1]); t = 0.42 + 0.2 * cav[w] + 0.2 * f1 + 0.12 * f2 + 0.16 * u + 0.1 * fein[w][:, 1]
    C[w] = rampe(t, (0.0, c3(.05, .075, .02)), (0.25, c3(.13, .19, .045)), (0.48, c3(.27, .35, .085)), (0.7, c3(.46, .52, .16)), (0.92, c3(.68, .69, .3)), (1.12, c3(.86, .82, .5))); C[w] = mi(C[w], C[w] * c3(1.22, .98, .6), u * 0.7); hh[w] += 0.004 * f1 + 0.003 * f2; bl = zellen(p * 7.0); m = weich(0.16, 0.1, bl[0]) * (bl[2] % 5 == 0); C[w] = mi(C[w], c3(.95, .93, .78), m)   # kleine Blüten
for name in ('Geweih', 'Kranz'):
    w = wo[name]; p = pos[w]; rinde(w, moos=0.5 if name == 'Geweih' else 0.9, grau=0.1); u = weich(6.3, 7.4, p[:, 1]) if name == 'Geweih' else 0 * w; C[w] = mi(C[w], C[w] * 0.55 + c3(.42, .35, .23), np.clip(u, 0, 1) * 0.75)
sag('Holz')
# Stein mit Kantenglanz, Rissen, Flechten und Runen
RUNEN = [[(0, -1, 0, 1), (0, .9, .6, .3), (0, .3, .6, -.3)], [(-.5, -1, -.5, 1), (.5, -1, .5, 1), (-.5, .3, .5, -.3)], [(0, -1, 0, 1), (-.6, .5, 0, 1), (.6, .5, 0, 1), (-.5, -.4, .5, -.4)], [(-.5, -1, 0, 0), (0, 0, -.5, 1), (.5, -1, 0, 0), (0, 0, .5, 1)], [(-.5, -1, -.5, .6), (-.5, .6, .5, -.2), (.5, -.2, .5, 1)], [(0, -1, 0, .2), (0, .2, -.6, 1), (0, .2, .6, 1), (-.4, -.5, .4, -.5)], [(-.5, 0, 0, 1), (0, 1, .5, 0), (.5, 0, 0, -1), (0, -1, -.5, 0)]]
def rune(x, y, k):   # Abstand zu den Strichen der Rune k (Feld -1..1)
    r = np.full(len(x), 9, np.float32)
    for i, S in enumerate(RUNEN):
        w = np.nonzero(k % len(RUNEN) == i)[0]
        if len(w):
            P = np.stack([x[w], y[w]], -1); dd = np.full(len(w), 9, np.float32)
            for a, b, c, d_ in S: a0, v = c3(a, b), c3(c - a, d_ - b); t = np.clip(((P - a0) @ v) / (v @ v), 0, 1); dd = np.minimum(dd, lang(P - a0 - t[:, None] * v))
            r[w] = dd
    return r
def stein(w, rand, rx, ry, rk, id_):
    p = pos[w]; f1, f2 = fbm(p * 3.1, 4), fbm(p * 14, 3); a, b, _ = zellen(p * 2.4 + 0.25 * rausch(p * 5)[:, None]); ri = weich(0.045, 0.012, b - a) * weich(-0.15, 0.25, fbm(p * 1.6 + 5, 2)); t = 0.46 + 0.24 * f1 + 0.13 * f2 + 0.1 * np.sin(id_ * 2.4) + 0.12 * nn[w][:, 1]
    x = rampe(t, (0, c3(.13, .15, .18)), (0.35, c3(.25, .29, .335)), (0.6, c3(.4, .45, .495)), (0.85, c3(.58, .63, .665)), (1.05, c3(.74, .78, .8))); x = mi(x, x * c3(1.1, 1.0, .82), weich(0.0, 0.5, fbm(p * 0.9 + 11, 2)) * 0.6); ka = weich(0.9, 0.25, rand) * weich(-0.45, 0.25, f2 + 0.25); x = mi(x, c3(.8, .84, .85), ka * 0.62); x = mi(x, x * 0.32, ri * 0.85); fl = weich(0.2, 0.42, fbm(p * 5 + 20, 3) + 0.15 * nn[w][:, 1]); x = mi(x, mi(c3(.32, .42, .12), c3(.6, .62, .28), weich(-0.3, 0.4, f2)), fl * 0.7); hh[w] += 0.006 * f1 + 0.004 * f2 - 0.016 * ri + 0.004 * fl
    if rk is not None: dd = rune(rx, ry, rk); s = weich(0.15, 0.09, dd); x = mi(x, c3(.66, 1.0, .25), s); E[w] += c3(.5, 1.0, .14) * (s * 1.0 + 0.3 * weich(0.42, 0.1, dd))[:, None]; hh[w] -= 0.014 * weich(0.2, 0.1, dd); x = mi(x, x * 0.45, weich(0.24, 0.15, dd) * (1 - s))
    C[w] = x
w = wo['Schulterstein']; u, v_, k = q[w].T; k = np.round(k).astype(int); br = np.where(k >= 20, 0.62, np.where(k >= 10, 0.62, 0.7)); stein(w, np.minimum(np.minimum(u, 1 - u) * 11, np.minimum(v_, 1 - v_) * 8), (u - 0.5) * 2 * 2.6, (0.56 - v_) * 2 * (2.1 if st else 2.1), np.where((k // 10 >= 1) , k * 3 + k // 10, 0), k.astype(float)) if False else None
kreis_ = (k // 10 >= 1); stein(w, np.minimum(np.minimum(u, 1 - u) * 11, np.minimum(v_, 1 - v_) * 8), np.where(kreis_, (u - 0.5) * 5.6, 9), (0.55 - v_) * 4.0, k * 3 + k // 10, k.astype(float))
w = wo['Armstein']; th, u, k = q[w].T; o = (k > 3.5); z = th / (2 * np.pi) * 10; stein(w, np.minimum(u, 1 - u) * 9, np.where(o, ((z % 1) - 0.5) * 3.6, 9), np.where(o, (0.5 - u) * 3.0, 9), (np.floor(z) * 3 + 1).astype(int), k); w2_ = w[(abs(z % 1) < 0.03)]; hh[w2_] -= 0.01
w = wo['Knoechel']; stein(w, np.clip(4 * abs(fein[w] @ np.ones(3, np.float32) * 0.2), 0, 1), 9 + 0 * w, 0 * w, 0 * w, q[w][:, 0])
def gold(w, p, n_, a):
    f1, f2 = fbm(p * 6, 3), fbm(p * 26, 2); g_ = 0.5 + 0.42 * n_[:, 1] + 0.16 * f1; x = rampe(g_, (0.02, c3(.2, .095, .025)), (0.3, c3(.46, .27, .07)), (0.55, c3(.76, .51, .16)), (0.78, c3(.97, .77, .34)), (1.0, c3(1.0, .93, .66))); x *= (1 + 0.1 * f2)[:, None]; return mi(x, c3(.13, .26, .17), weich(0.62, 0.3, a + 0.25 * f1) * 0.55), 0.0025 * f1 + 0.0018 * f2
w = np.nonzero(sto == GOLD)[0]; C[w], z = gold(w, pos[w], fein[w], ao[w]); hh[w] += z
for name in ('Krone', 'Schnalle', 'Schnalle_', 'Krone_'):   # Blattranken ins Gold graviert
    if name in wo and 'Krone' in name: w = wo[name]; th, u, k = q[w].T; z = abs(u - 0.5 - 0.2 * np.sin(th * 14)); m = weich(0.06, 0.025, z) * (k < 10); C[w] = mi(C[w], c3(.2, .1, .02), m * 0.8); hh[w] -= 0.006 * m
sag('Stein')
w = np.nonzero(sto == JUWEL)[0]; k = np.round(q[w][:, 0]).astype(int); m = q[w][:, 1]; hell = c3(.62, 1.0, .4, .8)[k % 4]; hell = np.where(m > 0.98, 0.92, hell); x = rampe(hell + 0.1 * m + 0.1 * rausch(pos[w] * 9), (0.35, c3(.02, .22, .1)), (0.65, c3(.1, .55, .22)), (0.85, c3(.35, .92, .4)), (1.05, c3(.88, 1.0, .82))); C[w] = x; E[w] = x * 0.55
w = np.nonzero(sto == HUT)[0]; u, a, _ = q[w].T; p = pos[w]; b = zellen(p * 7.5); fl = weich(0.3, 0.24, b[0]) * (u < 0.62); x = mi(c3(.80, .13, .05), c3(.42, .03, .03), weich(0.1, 0.65, u) + 0.2 * fbm(p * 5, 2)); x = mi(x, c3(.98, .92, .8), fl); un = u > 0.72; x = np.where(un[:, None], mi(c3(.55, .4, .27), c3(.93, .84, .66), 0.5 + 0.5 * np.sin(a * 26)), x); C[w] = x; hh[w] += 0.008 * fl; E[w] += c3(.5, .12, .03) * (0.16 * (1 - fl) * ~un)[:, None]
w = np.nonzero(sto == STIEL)[0]; C[w] = mi(c3(.72, .6, .42), c3(.95, .9, .76), np.clip(0.5 + faser(pos[w], 1, 40, 6), 0, 1))
def tuch(w):
    x, y, nr_ = q[w].T; innen = nr_ > 5; nr_ = nr_ % 10; we = 0.5 + 0.25 * np.sin(x * 210) * 1 + 0.25 * np.sin(y * 330); f = fbm(np.stack([x * 3, y * 5, nr_], -1), 3); c = rampe(0.45 + 0.35 * f + 0.12 * we + 0.18 * np.cos(x * 6 + 0.6) - 0.2 * y, (0, c3(.012, .07, .045)), (0.4, c3(.03, .185, .105)), (0.8, c3(.09, .34, .19)), (1.1, c3(.2, .5, .3)))
    ty = (0.72 - y) / 0.52; UU = [0.0, 0.1, 0.2, 0.3, 0.42, 0.53, 0.66, 0.76, 0.88, 1.0]; WW = [0.03, 0.05, 0.2, 0.13, 0.3, 0.19, 0.31, 0.18, 0.2, 0.0]; bw = np.interp(ty, UU, WW, left=-1, right=-1); lx = abs(x) * 0.62; dd = bw - lx; m = weich(0.0, 0.02, dd) * (ty > 0) * (ty < 1); stl = weich(0.03, 0.02, lx) * (ty > -0.14) * (ty <= 0.02); ad = np.maximum(weich(0.022, 0.01, lx), weich(0.03, 0.012, abs(((ty * 6 - lx * 9) % 1) - 0.5) * 0.17)) * m; g_ = mi(c3(.62, .4, .1), c3(1.0, .84, .42), np.clip(0.5 + 0.5 * f + 0.3 * we, 0, 1)); c = mi(c, g_, np.maximum(m, stl) * 0.95); c = mi(c, c3(.3, .17, .03), ad * 0.8)
    bo = weich(0.03, 0.015, abs(abs(x) - 0.8)) ; zz = weich(0.03, 0.012, abs(abs(x) - 0.88 - 0.03 * np.sin(y * 60))); c = mi(c, g_, np.maximum(bo, zz) * 0.9); c = mi(c, c * 0.35, innen * 1.0); c = mi(c, c * c3(.55, .45, .3), weich(0.7, 1.05, y + 0.3 * f) * 0.6); C[w] = c; hh[w] += 0.002 * we + 0.004 * m
tuch(np.nonzero(sto == TUCH)[0])
w = np.nonzero(sto == SEIL)[0]; u, a, k = q[w].T; dr = 0.5 + 0.5 * np.sin(a * 1.0 + u * 900 / 6.28); f = faser(pos[w], 1, 30, 30); x = rampe(0.3 + 0.5 * dr + 0.2 * f, (0.1, c3(.17, .1, .04)), (0.5, c3(.46, .32, .14)), (0.95, c3(.78, .62, .34))); x = np.where((k > 2.5)[:, None], rampe(0.5 + 0.6 * f, (0.1, c3(.11, .1, .035)), (0.6, c3(.26, .26, .08)), (1, c3(.45, .43, .17))), x); C[w] = x; hh[w] += np.where(k > 2.5, 0.003 * f, 0.007 * dr)
w = np.nonzero(sto == LICHT)[0]; y = q[w][:, 1]; x = rampe(1 - abs(y - 0.62) * 1.6, (0.1, c3(.95, .5, .1)), (0.6, c3(1.0, .82, .3)), (1, c3(1.0, .98, .8))); C[w] = x; E[w] = x * 1.0
w = np.nonzero(sto == AUGE)[0]; r_ = np.hypot(q[w][:, 0] - 0.05, q[w][:, 1] + 0.12); an = np.arctan2(q[w][:, 1] + 0.12, q[w][:, 0] - 0.05); st_ = 0.5 + 0.5 * np.sin(an * 34 + 3 * rausch(q[w] * 5)); x = rampe(r_, (0.0, c3(.05, .03, .0)), (0.12, c3(.12, .05, .0)), (0.16, c3(1.0, .74, .12)), (0.36, c3(1.0, .62, .08)), (0.56, c3(.95, .36, .03)), (0.72, c3(.35, .1, .01)), (1.0, c3(.1, .04, .01))); x = mi(x, x * 0.72, st_ * weich(0.14, 0.2, r_) * weich(0.58, 0.5, r_) * 0.6); C[w] = x; E[w] = x * (1.05 * weich(0.13, 0.18, r_) * weich(1.1, 0.5, r_))[:, None]
w = np.nonzero(sto == LID)[0]; rinde(w, moos=0)
w = np.nonzero(sto == HERZ)[0]; p = pos[w]; a, b, _ = zellen(p * 6 + 0.5 * rausch(p * 4)[:, None]); x = rampe(1 - (b - a) * 1.5 + 0.35 * fbm(p * 8, 3), (0.1, c3(.12, .5, .05)), (0.5, c3(.45, .95, .16)), (0.85, c3(.95, 1.0, .45)), (1.1, c3(1.0, 1.0, .85))); C[w] = x; E[w] = x * 1.0
w = np.nonzero(sto == MOOS)[0]; p = pos[w]; kl, k2 = fbm(p * 7, 3), fbm(p * 26, 3); x = rampe(0.45 + 0.4 * kl + 0.35 * k2 + 0.1 * nn[w][:, 1], (0.05, c3(.05, .12, .02)), (0.35, c3(.14, .28, .045)), (0.65, c3(.3, .48, .09)), (0.95, c3(.56, .7, .2))); b = zellen(p * 5.5); m = weich(0.17, 0.12, b[0]) * (b[2] % 4 == 0); x = mi(x, np.where((b[2] % 8 == 0)[:, None], c3(1.0, .82, .3), c3(.97, .95, .9)), m); C[w] = x; hh[w] += 0.022 * kl + 0.012 * k2 + 0.01 * m
sag('Farbe')
# ---- Licht im Bild: Umgebungsschatten, Kanten, oben heller; auf der Brille (ohne Relief) stärker
if st: li = 0.86 + 0.2 * fein[:, 1]
else: L_ = norm(A(0.25, 0.8, 0.55)); li = 0.7 + 0.42 * np.clip((fein @ L_) - (nn @ L_) * 0.55 + 0.2, -0.4, 1.0) + 0.1 * fein[:, 1]
leu = np.isin(sto, (AUGE, LICHT, HERZ, JUWEL)); sch = mi(c3(.20, .17, .20), c3(1, 1, 1), np.clip(0.24 + 0.95 * ao, 0, 1)); C = np.where(leu[:, None], C, C * sch * li[:, None]); E *= np.where(leu, 1, 0.75 + 0.25 * ao)[:, None]
# ---- in Bilder, Relief aus feiner Oberfläche und Zusatzhöhe
bild = lambda a, leer: (lambda z: (z.__setitem__((Y, X), a), z)[1])(np.full((GR, GR) + a.shape[1:], leer, np.float32)); iC, iE, iH = bild(C, 0), bild(E, 0), bild(hh, 0); nT = np.stack([(fein * tu).sum(-1), -(fein * tv).sum(-1), np.maximum((fein * nn).sum(-1), 0.2)], -1); iN = bild(nT, 0); iP = bild(pxm, 1.0); belegt = ja.copy()
# Kacheln: Blätter, Goldrohr, Niete
def kachel(k, fn):
    o = d['kuv'][k] * GR; lo_, hi_ = np.floor(o.min(0)).astype(int), np.ceil(o.max(0)).astype(int); yy, xx = np.meshgrid(np.arange(lo_[1], hi_[1]) + 0.5, np.arange(lo_[0], hi_[0]) + 0.5, indexing='ij'); a, b = o[1] - o[0], o[3] - o[0]; u = ((xx - o[0, 0]) * a[0] + (yy - o[0, 1]) * a[1]) / (a @ a); v = ((xx - o[0, 0]) * b[0] + (yy - o[0, 1]) * b[1]) / (b @ b); c, e, h_ = fn(np.clip(u.ravel(), 0, 1), np.clip(v.ravel(), 0, 1)); s = (slice(lo_[1], hi_[1]), slice(lo_[0], hi_[0])); f = lambda z: z.reshape(u.shape + z.shape[1:]); iC[s], iE[s], iH[s] = f(c), f(e), f(h_); iN[s] = (0, 0, 1); iP[s] = np.linalg.norm(a) / d['KB']; belegt[s] = True
PAL = [((.045, .13, .02), (.17, .36, .06), (.42, .62, .16)), ((.06, .17, .03), (.26, .46, .08), (.6, .74, .24)), ((.09, .16, .02), (.4, .5, .09), (.8, .82, .32)), ((.25, .1, .01), (.72, .4, .07), (.98, .78, .28))]
def laub(i):
    a, b, c = [c3(*z) for z in PAL[i]]
    def fn(u, v): x, y = (u - 0.5) * d['KB'], (v - 0.02) / 0.96; p = np.stack([x * 5, y * 5, 0 * x + i * 7], -1); f1 = fbm(p, 3); ad = np.maximum(weich(0.016, 0.005, abs(x)), weich(0.1, 0.02, abs(((y * 6.5 - abs(x) * 7 + 0.25) % 1) - 0.5)) * weich(0.33, 0.05, abs(x)) * 0.75); t = 0.5 + 0.3 * f1 + 0.25 * weich(0.0, 0.3, abs(x)) + 0.12 * y - 0.2 * weich(0.2, 0.0, y); z = rampe(t, (0.15, a), (0.5, b), (0.95, c)); z = mi(z, c * 1.05, ad * 0.7); fl = weich(0.3, 0.5, fbm(p * 2.2 + 3, 2)); z = mi(z, z * c3(.7, .5, .3), fl * 0.4); return z, z * (0.10 if i < 3 else 0.14), 0.012 * ad + 0.004 * f1
    return fn
for i in range(4): kachel(('blatt', i), laub(i))
def goldlaub(u, v): x, y = (u - 0.5) * d['KB'], v; p = np.stack([x * 4, y * 4, 0 * x], -1); ad = np.maximum(weich(0.02, 0.006, abs(x)), weich(0.1, 0.02, abs(((y * 6.5 - abs(x) * 7 + 0.25) % 1) - 0.5)) * 0.8); f1 = fbm(p, 3); z = rampe(0.35 + 0.5 * y + 0.25 * f1 - 0.35 * ad, (0, c3(.22, .1, .02)), (0.35, c3(.6, .37, .1)), (0.7, c3(.96, .75, .32)), (1, c3(1, .94, .68))); return z, z * 0.06, -0.012 * ad
kachel(('goldblatt', 0), goldlaub)
def goldrohr(u, v): a = np.arccos(np.clip((v - 0.5) / 0.46, -1, 1)); n_ = np.stack([0 * u, 0.1 + 0.85 * np.cos(a * 1.0), 0 * u], -1); p = np.stack([u * 3, v * 1.0, 0 * u], -1); ker = weich(0.1, 0.03, abs(((u * 14 + v * 1.6) % 1) - 0.5)) ; z, h_ = gold(None, p, n_, np.ones(len(u))); z = mi(z, z * 0.45, ker * 0.7); return z, z * 0.04, h_ - 0.008 * ker
def niete(u, v): r_ = np.hypot(u - 0.5, v - 0.5) / 0.45; n_ = np.stack([0 * u, (v - 0.5) / 0.45, 0 * u], -1); z, h_ = gold(None, np.stack([u, v, 0 * u], -1), n_, np.ones(len(u))); return z * (1.08 - 0.3 * r_ ** 3)[:, None], z * 0.04, h_
kachel(('rohr', 0), goldrohr); kachel(('kugel', 0), niete)
iv = ndi.distance_transform_edt(~belegt, return_distances=False, return_indices=True); fu = lambda a: a[iv[0], iv[1]]; iC, iE, iH, iN, iP = fu(iC), fu(iE), fu(iH), fu(iN), fu(iP); gx = (np.roll(iH, -1, 1) - np.roll(iH, 1, 1)) / 2 * iP; gy = (np.roll(iH, -1, 0) - np.roll(iH, 1, 0)) / 2 * iP; gx, gy = np.clip(gx, -0.8, 0.8), np.clip(gy, -0.8, 0.8); z = np.maximum(iN[..., 2], 0.25); iN = norm(np.stack([iN[..., 0] / z - gx, iN[..., 1] / z + gy, np.ones_like(z)], -1))
if not st: iC *= np.clip(1 + (gy * 0.5 - abs(gx) * 0.12) * 0.7, 0.6, 1.35)[..., None]
iC = np.clip(iC, 0, 1) ** (0.76 if st else 0.72) * 1.04; gr_ = iC.mean(-1, keepdims=True); iC = gr_ + (iC - gr_) * 1.12   # im Spiel steht er oft im Gegenlicht
s8 = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8); Image.fromarray(s8(iC)).save('../aus/farbe%d.png' % st); Image.fromarray(s8(iE)).resize((GR // 2, GR // 2), Image.LANCZOS).save('../aus/glut%d.png' % st); Image.fromarray(s8(iN * 0.5 + 0.5)).save('../aus/relief%d.png' % st); sag('fertig')
