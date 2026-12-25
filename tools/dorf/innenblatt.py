# Lose Kleinteile (Efeublätter, Moos), die durch die Wand in den Raum ragen: finden, mit WEG=1 entfernen (Dreiecke auf einen Punkt).  python3 innenblatt.py <dorf.glb>
import sys, os, json, struct, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
p = sys.argv[1]; b = bytearray(open(p, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(bytes(b[20:20 + n])); o0 = 28 + n; WEG = os.environ.get('WEG')
def lage(i): a = J['accessors'][i]; return o0 + J['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0), a
for N in J['nodes']:
    k = N['name']
    if not k.startswith('NH_S_Feld'): continue   # nur Mauerfelder tragen Efeu an der Außenseite
    for q in J['meshes'][N['mesh']]['primitives']:
        o, a = lage(q['attributes']['POSITION']); V = np.frombuffer(b, np.float32, a['count'] * 3, o).reshape(-1, 3); oi, ai = lage(q['indices']); t = np.uint16 if ai['componentType'] == 5123 else np.uint32; I = np.frombuffer(b, t, ai['count'], oi).reshape(-1, 3).copy()
        _, W = np.unique(np.round(V * 2e3).astype(int), axis=0, return_inverse=True); W = W.ravel(); E = W[I]; m = W.max() + 1; c = connected_components(coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 2]])), (m, m)), directed=False)[1]; T = c[E[:, 0]]; weg = 0
        for g in np.unique(T):
            f = T == g; P = V[I[f].ravel()]; lo, hi = P.min(0), P.max(0)
            if lo[2] < -0.15 and hi[2] > -0.14 and (hi - lo).max() < 0.40 and f.sum() < 12: print(k, 'Teil', int(f.sum()), 'Dreiecke', lo.round(2), hi.round(2)); weg += int(f.sum()); I[f] = I[f][:, :1] if WEG else I[f]
        if WEG and weg: b[oi:oi + I.nbytes] = I.astype(t).tobytes()
if WEG: open(p, 'wb').write(b)
