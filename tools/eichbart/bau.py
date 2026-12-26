# Eichbart Schritt 1: Körper fein und sparsam bauen, Bildplatz verteilen. Ergebnis: aus/bau<stufe>.pkl
import time, sys, pickle, numpy as np; from feld import *; import leib, kopf, geweih, teile
from teile import RINDE, BART, GEWEIH, BLATT, GOLD; import xatlas
st = int(sys.argv[1]) if len(sys.argv) > 1 else 1; t0 = time.time(); teile.FEIN[0] = st; sp = A(-1, 1, 1); sag = lambda *a: print(round(time.time() - t0, 1), *a, flush=True)
Z = dict(Leib=7600, Kopf=4000, Kiefer=1200, Schnauz=1500, Bart=2600, Hand=2500, Geweih=1300, Kranz=1700) if st else dict(Leib=1750, Kopf=1150, Kiefer=360, Schnauz=380, Bart=640, Hand=640, Geweih=360, Kranz=420)
import os
if os.path.exists('../aus/felder.pkl') and 'neu' not in sys.argv: F, B, Tk, tl, K, Ki, Sc, Ba, H, HG, G, Kr, Ge = pickle.load(open('../aus/felder.pkl', 'rb')); sag('Felder geladen')
else:
    F, B, Tk, tl = leib.baue(0.018); sag('Leib'); K = kopf.schaedel(0.0125); Ki = kopf.kiefer(0.0125); Sc = kopf.bart(0.0145, 'schnauz'); Ba = kopf.bart(0.0145); H, HG = kopf.hand(0.0135); G, Kr, Ge = geweih.baue(0.0155); sag('Felder'); pickle.dump((F, B, Tk, tl, K, Ki, Sc, Ba, H, HG, G, Kr, Ge), open('../aus/felder.pkl', 'wb'))
if 'nur' in sys.argv: sys.exit()
felder = dict(Leib=F, Kopf=K, Kiefer=Ki, Schnauz=Sc, Bart=Ba, Hand=H, Geweih=G, Kranz=Kr); stoff = dict(Schnauz=BART, Bart=BART, Geweih=GEWEIH, Kranz=GEWEIH); netze = []   # (name, v, f, n, q, stoff, knochen, dicht, spiegel)
def duenn(Fe, ziel, halb=False):
    D = ndi.gaussian_filter(Fe.D, 0.8); i0 = len(D) // 2 if halb else 0; v, f, _, _ = measure.marching_cubes(D[i0:], 0.0); v = v * Fe.h + Fe.lo; v[:, 0] += i0 * Fe.h; v = v.astype(np.float32); f = f.astype(np.int32); v, f = einfach(v, f, min(len(f), ziel * 8)); v, f = einfach(v, f, ziel)
    if halb: v[abs(v[:, 0]) < Fe.h * 1.2, 0] = 0
    a = v[f]; g = lang(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])) > 1e-9; f = f[g]; u, i = np.unique(f, return_inverse=True); return v[u].astype(np.float32), i.reshape(-1, 3).astype(np.int32)
def ecken_n(v, f): a = v[f]; w = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); n = np.zeros_like(v); [np.add.at(n, f[:, k], w) for k in range(3)]; return norm(n)
for name, Fe in felder.items():
    if name == 'Leib': continue
    v, f = duenn(Fe, Z[name]); netze.append(dict(name=name, v=v, f=f, n=norm(ecken_n(v, f) * 0.5 + Fe.grad(v, ndi.gaussian_filter(Fe.D, 2.0)) * 0.5), q=np.zeros((len(v), 3), np.float32), stoff=stoff.get(name, RINDE), knochen=None, dicht=dict(Kopf=1.55, Kiefer=1.4, Schnauz=1.15, Bart=1.05, Hand=1.15, Geweih=0.95, Kranz=0.8)[name], spiegel=name in ('Hand', 'Geweih')))
v, f = duenn(F, Z['Leib'], True); n = norm(ecken_n(v, f) * 0.4 + F.grad(v, ndi.gaussian_filter(F.D, 2.0)) * 0.6); n[v[:, 0] == 0, 0] = 0; n = norm(n); m = v[f].mean(1); dR, dA, dB = [Tk.wert(m, tl[k]) for k in ('Rumpf', 'Arm1', 'Bein1')]; rumpf = (dR < np.minimum(dA, dB)) & (m[:, 1] > 2.2) & (m[:, 0] < 1.15)
def teilnetz(f): u, i = np.unique(f, return_inverse=True); return u, i.reshape(-1, 3).astype(np.int32)
for name, wahl, sy, mult in (('Glieder', ~rumpf, True, 1), ('RumpfL', rumpf, False, 1), ('RumpfR', rumpf, False, -1)):
    u, g = teilnetz(f[wahl]); w = v[u] * A(mult, 1, 1); nn = n[u] * A(mult, 1, 1); netze.append(dict(name=name, v=w, f=g if mult > 0 else g[:, ::-1], n=nn, q=np.zeros((len(u), 3), np.float32), stoff=RINDE, knochen=None, dicht=1.0 if sy else 1.2, spiegel=sy))
sag('Netze'); T = teile.baue(F, K, H, HG, Ge); sag('Teile')
for t in T: netze.append(dict(name=t.name, v=t.v, f=t.f, n=t.n, q=t.q, stoff=t.stoff, knochen=t.knochen, dicht=t.dicht, spiegel=t.spiegel, gleich=t.gleich))
ges = sum(len(m['f']) * (1 + bool(m['spiegel'])) for m in netze); sag('Dreiecke', ges)
# Verdecktes weg: tief in anderen Teilen oder unter der Schulterplatte
c0 = A(1.93, 4.86, -0.05); ax0 = norm(A(0.42, 1, 0.05))
def drin(Fe, p): return np.where(((p > Fe.lo + 0.03) & (p < Fe.lo + Fe.h * (Fe.n - 1) - 0.03)).all(-1), Fe.wert(p), 9.0)
def raus(m):
    p = m['v'][m['f']].mean(1); w = np.zeros(len(p), bool); n = m['name']
    if n == 'Glieder': d = p - c0; r_ = lang(d); w |= (r_ < 1.05) & ((d @ ax0) / np.maximum(r_, 1e-6) > np.cos(1.0)); w |= drin(H, p) < -0.1
    if n == 'Hand': w |= drin(F, p) < -0.14
    if n == 'Kopf': w |= (drin(F, p) < -0.22) & (p[:, 1] < 5.0)
    if n == 'Kiefer': w |= (drin(K, p) < -0.07)
    if n in ('Bart', 'Schnauz'): w |= (np.minimum(drin(K, p), drin(Ki, p)) < -0.05)
    if n == 'Geweih': w |= drin(K, p) < -0.06
    if n == 'Kranz': w |= drin(F, p) < -0.08
    if n == 'Schulterstein': w |= (np.arccos(np.clip(norm(p - c0) @ ax0, -1, 1)) < 0.42)
    return w
for m in netze:
    w = raus(m)
    if w.any(): u, g = teilnetz(m['f'][~w]); m.update(v=m['v'][u], n=m['n'][u], q=m['q'][u], f=g)
ges = sum(len(m['f']) * (1 + bool(m['spiegel'])) for m in netze); sag('sichtbar', ges)
def glatt(m, it):   # geglättete Fassung nur für die Kartenaufteilung
    v, f = m['v'].astype(np.float64), m['f']; key = np.unique(np.round(v, 5), axis=0, return_inverse=True)[1].reshape(-1); k = key.max() + 1; f = key[f]; e_ = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e_ = np.unique(np.sort(e_, 1), axis=0); cnt = np.bincount(e_.ravel(), minlength=k)[:, None]; x = np.zeros((k, 3)); x[key] = v
    for _ in range(it): su = np.zeros_like(x); np.add.at(su, e_[:, 0], x[e_[:, 1]]); np.add.at(su, e_[:, 1], x[e_[:, 0]]); x = x * 0.4 + 0.6 * su / np.maximum(cnt, 1)
    x = x.astype(np.float32); nn = ecken_n(x, f); return x[key], nn[key]
print(sorted([(len(m['f']) * (1 + bool(m['spiegel'])), m['name']) for m in netze], reverse=True)[:22])
# Goldrohre und Nieten abtrennen: sie teilen sich je eine Kachel
neu = []
for m in netze:
    if m['stoff'] != GOLD or m.get('gleich'): neu.append(m); continue
    c = m['q'][m['f'][:, 0], 2]
    for art, w in (('rohr', c == 100), ('kugel', c == 200), (None, (c != 100) & (c != 200))):
        if w.any(): u, g = teilnetz(m['f'][w]); neu.append({**m, 'v': m['v'][u], 'n': m['n'][u], 'q': m['q'][u], 'f': g, 'gleich': art, 'name': m['name'] + ('_' + art if art else '')})
netze = neu
# ---- Bildplatz: alles außer Laub über xatlas, Laub teilt sich Kacheln
GR = 2048 if st else 1024; RAND = 4 if st else 3; blatt = dict(blatt=[], goldblatt=[]); liste = [m for m in netze if not m.get('gleich')]
KB, KH = (0.62, 1.0) if st else (0.7, 1.0)
kach = [('blatt', i) for i in range(4)] + [('goldblatt', 0), ('rohr', 0), ('kugel', 0)]; KM = {'rohr': (1.0, 0.3), 'kugel': (0.3, 0.3)}
for m in liste:
    if m['name'] in felder or m['name'] in ('Glieder', 'RumpfL', 'RumpfR'): m['uv_v'], m['uv_n'] = glatt(m, {'Bart': 3, 'Schnauz': 3, 'Geweih': 2, 'Kranz': 3, 'Hand': 5, 'Kopf': 6, 'Kiefer': 4}.get(m['name'], 9) if st else 2)
    else: m['uv_v'], m['uv_n'] = m['v'], m['n']
def packe(dichte):
    at = xatlas.Atlas()
    for m in liste: at.add_mesh(m['uv_v'] * m['dicht'], m['f'].astype(np.uint32), m['uv_n'])
    for k in kach: b, h = KM.get(k[0], (KB, KH)); at.add_mesh(np.array([(0, 0, 0), (b, 0, 0), (b, h, 0), (0, h, 0)], np.float32) * 1.7, np.array([(0, 1, 2), (0, 2, 3)], np.uint32))
    c = xatlas.ChartOptions(); c.max_cost = 8.0; c.normal_deviation_weight = 1.1; c.normal_seam_weight = 1.0; c.roundness_weight = 0.005; c.straightness_weight = 2.0; c.max_iterations = 2; p = xatlas.PackOptions(); p.resolution = 0; p.texels_per_unit = dichte; p.padding = RAND; p.bilinear = True; at.generate(c, p); return at
d = 100.0 * (GR / 2048); 
for i in range(6):
    at = packe(d); g = max(at.width, at.height); sag('Atlas', round(d, 1), at.width, at.height, 'Karten', at.chart_count, 'Nutzung', round(float(at.utilization), 3))
    if 0.965 * GR <= g <= GR: break
    d *= GR * 0.985 / g
W, HH = at.width, at.height; print(sorted([(at[i][1].shape[0], len(np.unique(at[i][0])), m['name']) for i, m in enumerate(liste)], reverse=True)[:3])
for i, m in enumerate(liste): vm, idx, uv = at[i]; m['v'], m['n'], m['q'], m['f'], m['uv'] = m['v'][vm], m['n'][vm], m['q'][vm], idx.astype(np.int32), (uv * A(W, HH) / GR).astype(np.float32)
kuv = {}
for i, k in enumerate(kach): vm, idx, uv = at[len(liste) + i]; o = np.zeros((4, 2)); o[vm] = uv * A(W, HH) / GR; kuv[k] = o   # Ecken (0,0),(1,0),(1,1),(0,1)
for m in netze:
    if not m.get('gleich'): continue
    q = m['q']; g = m['gleich']; nr = (q[:, 2].astype(int) % 4) if g == 'blatt' else 0 * q[:, 2].astype(int); O = np.stack([kuv[(g, int(k))] for k in nr])
    if g == 'rohr': w = q[:, 0] * 6 % 2; x, y = 0.02 + 0.96 * np.where(w > 1, 2 - w, w), 0.5 + 0.46 * np.cos(q[:, 1])
    elif g == 'kugel': x, y = 0.5 + 0.45 * m['n'][:, 0], 0.5 + 0.45 * m['n'][:, 1]
    else: x, y = q[:, 1] / KB + 0.5, q[:, 0] * 0.96 + 0.02
    m['uv'] = (O[:, 0] + (O[:, 1] - O[:, 0]) * x[:, None] + (O[:, 3] - O[:, 0]) * y[:, None]).astype(np.float32)
pickle.dump(dict(netze=netze, kuv=kuv, KB=KB, GR=GR, dichte=d, stufe=st), open('../aus/bau%d.pkl' % st, 'wb')); sag('fertig')
