# Nacharbeit am gebackenen Dorf: Dachgauben enden an der Schalung, Bretter der Schalung ohne Fugen, Dachrand am Turm. Eckturm am Steinhaus: der Teil, der innen in die Zimmerecke und unter das Dach ragt, wird an Innenwand und Dachschräge sauber abgeschnitten (Schnittkante liegt in Wand und Dach).
#   python3 eckschnitt.py <dorf.glb>
import sys, json, struct, numpy as np
p = sys.argv[1]; b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:28 + n + J['buffers'][0]['byteLength']])
if J['asset'].get('extras', {}).get('eckschnitt'): sys.exit(print('Eckturm ist schon beschnitten'))
ZIMMER = [lambda P: -0.10 - P[0], lambda P: -0.09 - P[2], lambda P: 3.38 - 0.9 * P[0] - P[1]]   # alle > 0: im Zimmer
SCHLITZ = [lambda P: 0.08 - P[0], lambda P: -0.09 - P[2], lambda P: P[1] - 3.10, lambda P: 3.38 - 0.78 * P[0] - P[1]]   # zwischen Wandkrone und Dach, von innen zu sehen
def lies(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(bytes(B), t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
def schreib(i, d):
    a = J['accessors'][i]; v = dict(J['bufferViews'][a['bufferView']]); B.extend(b'\0' * (-len(B) % 4)); v['byteOffset'] = len(B); r = d.tobytes(); v['byteLength'] = len(r); B.extend(r); J['bufferViews'].append(v); a['bufferView'] = len(J['bufferViews']) - 1; a['byteOffset'] = 0; a['count'] = len(d)
    if 'min' in a: a['min'], a['max'] = d.min(0).tolist(), d.max(0).tolist()
def teile(poly, f):   # Vieleck an f = 0 teilen: (innen, außen)
    i, a = [], []
    for k in range(len(poly)):
        P, Q = poly[k], poly[(k + 1) % len(poly)]; u, w = f(P), f(Q); (i if u > 0 else a).append(P)
        if (u > 0) != (w > 0): M = P + (Q - P) * (u / (u - w)); i.append(M); a.append(M)
    return i, a
def schneide(V, I, ab):
    neu, D = [], []
    for t in I:
        rest = [V[k] for k in t]; F = np.array([[f(P) for P in rest] for f in ab])
        if (F.max(1) <= 0).any(): D.append(tuple(t)); continue   # ganz draußen
        if (F > 0).all(): continue                                 # ganz drinnen
        for f in ab:
            rest, a = teile(rest, f)
            if len(a) > 2: o = len(V) + len(neu); neu += a; D += [(o, o + k, o + k + 1) for k in range(1, len(a) - 1)]
            if len(rest) < 3: break
    W = np.concatenate([V, np.array(neu)]) if neu else V; L = np.linalg.norm(W[:, 3:6], axis=1, keepdims=True); W[:, 3:6] /= np.maximum(L, 1e-9); D = np.array(D)
    T = W[D][:, :, :3]; return W, D[np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) > 1e-9]
RUND = lambda r, h: [(lambda P, c=np.cos(w), s=np.sin(w): r - P[0] * c - (P[2] - 3) * s) for w in np.arange(12) * np.pi / 6] + [lambda P: h - P[1]]   # Turmkörper, gesehen vom Dachrand aus: oben schmal, unterm Kragen (Ende von Ortgang und Traufe) breit
def dachrand():   # NH_D_Schuppe_T = NH_D_Schuppe_L, im Turmkörper abgeschnitten (Ortgang, Traufe und Pfettenkopf stoßen sonst durch den Turmkegel)
    N = next(N for N in J['nodes'] if N['name'] == 'NH_D_Schuppe_L'); m = json.loads(json.dumps(J['meshes'][N['mesh']])); m['name'] = 'NH_D_Schuppe_T'
    for q in m['primitives']:
        A = q['attributes']; K_ = ('POSITION', 'NORMAL', 'TEXCOORD_0'); assert set(A) == set(K_); W = np.concatenate([lies(A[k]).astype(np.float64) for k in K_], 1); I = lies(q['indices']).reshape(-1, 3)
        D = I.astype(np.int64)
        for ab in (RUND(0.86, 4.6), RUND(1.06, 3.35)): W, D = schneide(W, D, ab)
        b_, R = np.unique(D.ravel(), return_inverse=True); W = W[b_].astype(np.float32); print('Dachrand am Turm:', len(I), '→', len(D), 'Dreiecke')
        for k, d in zip(K_, (W[:, :3], W[:, 3:6], W[:, 6:8])): J['accessors'].append(dict(J['accessors'][A[k]])); A[k] = len(J['accessors']) - 1; schreib(A[k], d)
        J['accessors'].append(dict(J['accessors'][q['indices']])); q['indices'] = len(J['accessors']) - 1; schreib(q['indices'], R.astype(I.dtype).reshape(-1, 1))
    J['meshes'].append(m); K = json.loads(json.dumps(N)); K['name'] = 'NH_D_Schuppe_T'; K['mesh'] = len(J['meshes']) - 1; J['nodes'].append(K); i = len(J['nodes']) - 1; [z['nodes'].append(i) for z in J['scenes'] if J['nodes'].index(N) in z['nodes']]
def fugen():   # Schalung innen: jedes Brett an Ober- und Unterkante 4 mm länger, sonst blitzen die Ziegel durch die Fugen
    z = 0
    for N in J['nodes']:
        if not N['name'].startswith('NH_D_'): continue
        for q in J['meshes'][N['mesh']]['primitives']:
            V = lies(q['attributes']['POSITION']).copy(); I = lies(q['indices']).reshape(-1, 3); T = V[I]; G = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); L = np.linalg.norm(G, axis=1); breit = np.ptp(T[:, :, 0], axis=1); hoch = np.ptp(T[:, :, 1], axis=1)
            brett = (L > 0.1) & (G[:, 1] < -0.4 * L) & (breit > 0.55) & (hoch > 0.15) & (hoch < 0.42); kan = {}
            for t, l in zip(T[brett], L[brett]):
                u, o = t[t[:, 1].argmin()], t[t[:, 1].argmax()]; r = np.array([0, o[1] - u[1], o[2] - u[2]]); r = r / np.linalg.norm(r) * 0.004
                for e in t: kan[tuple(e.round(4))] = r if e[1] > (u[1] + o[1]) / 2 else -r
            for i, e in enumerate(V):
                r = kan.get(tuple(e.round(4)))
                if r is not None: V[i] = e + r; z += 1
            schreib(q['attributes']['POSITION'], V)
    print('Schalung:', z, 'Eckpunkte nachgezogen')
fugen(); dachrand()
DACH = [(-0.09, 6.95), (0.141, 6.589), (0.3725, 6.236), (0.6095, 5.886), (0.856, 5.544), (1.112, 5.208), (1.378, 4.88), (1.6515, 4.557), (1.9365, 4.2435), (2.237, 3.944), (2.55, 3.657), (2.87, 3.38)]   # Unterseite der Schalung (z, y)
UNTERM_DACH = [[lambda P, a=a: P[2] - a[0], lambda P, b=b: b[0] - P[2], lambda P, a=a, b=b: a[1] + (P[2] - a[0]) * (b[1] - a[1]) / (b[0] - a[0]) + 0.03 - P[1]] for a, b in zip(DACH, DACH[1:])]
for N in J['nodes']:
    if N['name'] == 'NH_Eckturm': bereiche = (ZIMMER, SCHLITZ)
    elif N['name'].startswith('NH_Gaube_'): bereiche = UNTERM_DACH   # Dachgauben: was unter der Schalung ins Zimmer hängt
    else: continue
    for q in J['meshes'][N['mesh']]['primitives']:
        A = q['attributes']; X = [lies(A[k]).astype(np.float64) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')]; W = np.concatenate(X, 1); D = lies(q['indices']).reshape(-1, 3).astype(np.int64); vor = len(D)
        for ab in bereiche: W, D = schneide(W, D, ab)
        benutzt, R = np.unique(D.ravel(), return_inverse=True); W = W[benutzt].astype(np.float32); D = R.astype(lies(q['indices']).dtype).reshape(-1, 1); assert len(W) < 65536
        schreib(A['POSITION'], W[:, :3]); schreib(A['NORMAL'], W[:, 3:6]); schreib(A['TEXCOORD_0'], W[:, 6:8]); schreib(q['indices'], D); print(N['name'][3:] + ':', vor, '→', len(D) // 3, 'Dreiecke')
J['asset'].setdefault('extras', {})['eckschnitt'] = 1; J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); B.extend(b'\0' * (-len(B) % 4))
open(p, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + bytes(B))
