# Sandhügel an den Fundstücken kenntlich machen: Ihre Ecken wandern in der Bildlage um 1 nach oben (dasselbe Bild, es wiederholt sich).
# Der Stoff erkennt sie daran und färbt sie im Ton des Bodens der jeweiligen Stimmung (v2/js/wuestenwerk.js, sandton()).
#   ZIEL=<Ordner> python3 wueste.py sand          dann        python3 -I sandton.py <kit.glb> <Ordner>/sand.json          vor dem Packen
import sys, json, struct, numpy as np
p, q = sys.argv[1:]; b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); SAND = json.load(open(q)); TYP = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}
def sicht(i, k): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; assert 'byteStride' not in v or v['byteStride'] == k * 4; return np.frombuffer(B, TYP[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
for x in J['nodes']:
    if 'mesh' not in x or x.get('name') not in SAND: continue
    K = {tuple(np.round(np.array(c) * 500).astype(int) + d) for c in SAND[x['name']] for d in np.ndindex(2, 2, 2)} | {tuple(np.round(np.array(c) * 500).astype(int) - d) for c in SAND[x['name']] for d in np.ndindex(2, 2, 2)}; z = 0
    for r in J['meshes'][x['mesh']]['primitives']:
        P = sicht(r['attributes']['POSITION'], 3); U = sicht(r['attributes']['TEXCOORD_0'], 2); I = sicht(r['indices'], 1).reshape(-1, 3); da = np.array([tuple(c) in K for c in np.round(P * 500).astype(int)]); T = I[da[I].all(1)]
        E = np.unique(T); rest = np.unique(I[~da[I].all(1)]); E = E[~np.isin(E, rest)]; U.flags.writeable or None; U[E, 1] += 1.0; z += len(E)
    print(x['name'], z, 'Sandecken von', len(SAND[x['name']]))
open(p, 'wb').write(b[:28 + n] + bytes(B))
