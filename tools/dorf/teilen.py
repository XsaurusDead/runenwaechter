# Bildplatz sparen: Stücke, die mehrfach vorkommen, teilen sich ihren Platz im Bild (fein.backe liest b.mehr['folge']).
#   Lage: gleiches Stück an gleicher Stelle in mehreren Bausteinen (Balken von F_Mann und K_Mann, Sparren unter D_Rot und D_Gold): ein Platz
#   Kachelware: Ziegel, Schindeln, Rundhölzer, Dielen, Mauersteine: höchstens so viele verschiedene, wie in KACHEL steht
# Zugeordnet wird Fläche für Fläche (Richtung und Ort im eigenen Rahmen): fehlen einem Stück verdeckte Seiten, passt es trotzdem zum ganzen Vorbild.
import numpy as np, re, math, random, collections
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
KACHEL = dict(ziegel_r=26, ziegel_g=26, schuppe=26, schindel=30, stamm=8, stamm_z=10, diele=13, diele_y=8, hell=14, hell_q=8, stein=48, hau=36, backstein=20, fach=26, fach_q=26, fach_z=6, wind=12)
SCHARF = dict(glas=0.45, dunkel=0.2, diele=0.7, putz=0.85, putz_s=0.85, putz_i=0.85, moos=0.7, reet=0.85, stein=1.12, ziegel_r=1.12, ziegel_g=1.12, schuppe=1.12, schindel=1.12, hell=1.1)   # Bildschärfe je Stoff: Kachelware braucht wenig Platz und darf schärfer sein
EN = dict(fach=0.10, fach_q=0.10, fach_z=0.05, wind=0.10, hell=0.18, hell_q=0.18, diele=0.10)   # erlaubte Abweichung der Maße
ZIEGEL = {'ziegel_r', 'ziegel_g', 'schuppe', 'schindel'}
WAND = {'putz', 'putz_s', 'klinker', 'dunkel'}   # hier liegt der Schatten der Nachbarn im Bild: nur unter echten Geschwistern teilen
FERN = [(r'NH_(D|First|Gaube|Kamin|Wetterfahne)_?', 0.68), (r'NH_(Giebel|Eckturm)', 0.72), (r'NH_Vordach', 0.85), (r'NH_T_Helm', 0.6), (r'NH_T_Ruine', 0.75), (r'NH_T_Kranz', 0.85), (r'NH_(Tuer|Laterne|F_Tuer|K_Tuer|S_Tuer|B_Tuer)', 1.15)]   # Dächer und Giebel sieht man nie aus der Nähe, Türen immer
def sippe(n): return re.sub(r'_(T|R)$', '', n.replace('Giebel_G_1', 'Giebel_F_1').replace('Tuer_G', 'Tuer_K')) if not n.startswith('NH_D_') else n
class Stueck: pass
def passt(q, r, tol):
    """Ecken von q auf die Ecken des Vorbilds r: (von, nach) oder nichts"""
    von, nach = [], []
    for i in range(len(q.lt)):
        c = np.flatnonzero((r.lt == q.lt[i]) & ((r.n @ q.n[i]) > 0.86))
        if not len(c): return None
        e = ((r.m[c] - q.m[i]) ** 2).sum(1); j = c[int(e.argmin())]
        if e.min() > tol * tol: return None
        A, B = q.p[i], r.p[j]; k = len(A); s = min(range(k), key=lambda s: float(((A - np.roll(B, -s, 0)) ** 2).sum()))
        nach.append(q.ls[i] + np.arange(k)); von.append(r.ls[j] + (np.arange(k) + s) % k)
    return np.concatenate(von), np.concatenate(nach)
def folgen(BAUTEN):
    alle = eigen = 0.0; T = []; REST = collections.Counter(); rz = random.Random(9)
    for b in BAUTEN:
        b.mehr['dichte'] = next((k for r, k in FERN if re.match(r, b.name)), 1.0)
        me = b.o.data; n = len(me.polygons); L = len(me.loops); g = lambda q, f, m, t=np.int32: (lambda a: (q.foreach_get(f, a), a)[1])(np.empty(m, t))
        ls, lt, mi, fl = g(me.polygons, 'loop_start', n), g(me.polygons, 'loop_total', n), g(me.polygons, 'material_index', n), g(me.polygons, 'area', n, np.float32); no = g(me.polygons, 'normal', n * 3, np.float32).reshape(-1, 3); vi = g(me.loops, 'vertex_index', L); co = g(me.vertices, 'co', len(me.vertices) * 3, np.float32).reshape(-1, 3).astype(float); bl = g(me.attributes['blatt'].data, 'value', n); d = g(me.attributes['dichte'].data, 'value', n, np.float32); w = fl * d * d * b.mehr.get('dichte', 1.0) ** 2
        d = d * np.array([SCHARF.get(x, 1.0) for x in b.stoffe], np.float32)[mi]
        _, ort = np.unique(np.round(co / 0.0004).astype(np.int64), axis=0, return_inverse=True); ort = ort.reshape(-1); v = ort[vi]; anf = np.repeat(v[ls], lt); k = connected_components(coo_matrix((np.ones(L, np.int8), (anf, v)), shape=(ort.max() + 1,) * 2), directed=False)[1]; kf = k[v[ls]]
        g_ = np.zeros(kf.max() + 1); np.add.at(g_, kf, fl); kern = (g_[kf] > 3.0) & np.isin(mi, [i for i, x in enumerate(b.stoffe) if x in ZIEGEL | {'diele_y'}]); d[kern] *= 0.3   # Dachkern unter den Ziegeln, Untersicht aus einem Stück
        me.attributes['dichte'].data.foreach_set('value', d); w = fl * d * d * b.mehr.get('dichte', 1.0) ** 2
        b._bl, b._nr = bl, int(bl.max()) + 1; b.mehr['folge'] = {}; alle += float(w.sum()); o = np.argsort(kf, kind='stable')
        for f in np.split(o, np.flatnonzero(np.diff(kf[o])) + 1):
            f = f[bl[f] < 0]
            if not len(f): continue
            q = Stueck(); q.b, q.f, q.A = b, f, float(w[f].sum()); q.st = '+'.join(sorted({b.stoffe[i] for i in mi[f]})); q.ls, q.lt, N = ls[f], lt[f], no[f].astype(float); P = [co[vi[a:a + z]] for a, z in zip(q.ls, q.lt)]; q.art = 'k' if q.st in KACHEL else 'p'
            if q.st in ZIEGEL:   # eigener Rahmen aus der größten Fläche (Ziegel liegen je nach Hang schräg)
                h = int(np.argmax(fl[f])); e3 = N[h]; H = P[h]; kl = np.roll(H, -1, 0) - H; e1 = kl[int(np.argmax((kl ** 2).sum(1)))]; e1 = e1 - e3 * (e1 @ e3); e1 /= np.linalg.norm(e1) + 1e-12; R = np.stack([e1, np.cross(e3, e1), e3]); q.dreh = [R]
            else: q.dreh = [np.eye(3)]
            q.P, q.N = P, N; W_ = np.concatenate(P); q.lo, q.hi = W_.min(0), W_.max(0); q.gross = float((q.hi - q.lo).max()); T.append(q)
    def rahmen(q, R):
        W_ = np.concatenate(q.P) @ R.T; lo, hi = W_.min(0), W_.max(0); d = np.maximum((hi - lo) / 2, 0.004); s = Stueck(); s.d = d; s.p = [((p @ R.T) - (lo + hi) / 2) / d for p in q.P]; s.m = np.array([p.mean(0) for p in s.p]); s.n = q.N @ R.T; s.lt, s.ls = q.lt, q.ls; return s
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector as V_
    # Vorbilder nur aus der helleren Hälfte: Ihr gebackener Schatten gilt für alle Kopien, und ein Stein hinter Efeu machte sonst überall schwarze Flecken
    RI = [np.array((math.sqrt(1 - z * z) * math.cos(w), math.sqrt(1 - z * z) * math.sin(w), z)) for i in range(14) for z, w in ((0.15 + 0.85 * (i + 0.5) / 14, i * 2.39996),)]
    for b in BAUTEN:
        me = b.o.data; BV = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        for q in T:
            if q.b is not b: continue
            A = np.array([np.linalg.norm(sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(p) - 1))) for p in q.P]); su = 0.0; ges = 0.0
            for i in np.argsort(-A)[:6]:
                n = q.N[i]; h = np.array((1.0, 0, 0)) if abs(n[0]) < 0.8 else np.array((0, 1.0, 0)); t = np.cross(n, h); t /= np.linalg.norm(t); u = np.cross(n, t); o = V_(q.P[i].mean(0) + n * 0.006); su += A[i] * sum(BV.ray_cast(o, V_(d[0] * t + d[1] * u + d[2] * n), 0.7)[0] is None for d in RI) / len(RI); ges += A[i]
            q.offen = su / (ges + 1e-12)
    MED = {st: float(np.median([q.offen for q in T if q.st == st])) for st in {q.st for q in T}}
    for q in T: q.trueb = q.art == 'k' and q.offen < MED[q.st]
    Z90 = [np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]]) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1))]; V = collections.defaultdict(list)
    for q in sorted(T, key=lambda q: (q.trueb, -len(q.lt), -q.A)):
        gef = []; k1 = ('k', q.st) if q.art == 'k' and q.gross < 2.4 else None; eins = rahmen(q, q.dreh[0]); k2 = ('p', q.st, sippe(q.b.name) if set(q.st.split('+')) & WAND else ''); mitte = (q.lo + q.hi) / 2; d2 = q.hi - q.lo
        for r in V[k2]:   # gleiche Stelle, gleiche Maße
            if r.b is not q.b and np.abs(r.mitte - mitte).max() < 0.035 and np.abs(r.d2 - d2).max() < 0.05:
                z = passt(eins, r.eins, 0.12) if q.st not in ZIEGEL else None
                if z: gef = [(r, z)]; break
        if not gef and k1:
            for lager, R in [(l, R) for l in ((k1, ('t', q.st)) if q.trueb else (k1,)) for R in (Z90 if q.st not in ZIEGEL else [np.eye(3)])]:   # 't': verschattete Stücke ohne helles Vorbild teilen nur untereinander
                if lager[0] == 't' and gef: break
                s = rahmen(q, R) if q.st not in ZIEGEL else eins
                for r in V[lager]:
                    v = s.d / r.eins.d
                    if v.max() < 1 + EN.get(q.st, 0.28) and v.min() > 1 / (1 + EN.get(q.st, 0.28)) and (z := passt(s, r.eins, 0.30)): gef.append((r, z))
                if len(gef) >= 4: break
            if len(V[k1]) < KACHEL[q.st] and len(gef) < 5 and not q.trueb: gef = []   # erst Vielfalt sammeln
        if gef: r, (von, nach) = gef[rz.randrange(len(gef))]; q.b._bl[q.f] = q.b._nr; q.b.mehr['folge'][q.b._nr] = (r.b, von, nach); q.b._nr += 1
        else: q.eins, q.mitte, q.d2 = eins, mitte, d2; V[k2].append(q); k1 and V[('t', q.st) if q.trueb else k1].append(q); eigen += q.A; REST[q.st] += q.A
    for b in BAUTEN: b.o.data.attributes['blatt'].data.foreach_set('value', b._bl)
    print('Rest', [(k, round(v)) for k, v in REST.most_common(26)], flush=True); print(f'Bildteilung: {alle:.0f} m² gewichtet, davon eigener Platz {eigen:.0f} m², {len(T)} Stücke', flush=True)
