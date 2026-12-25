# Netze mit mehr als 65535 Ecken in zwei Hälften (unten, oben) teilen: Die Fernlisten (_fern.bin) kennen nur 16-Bit-Nummern.
#   python3 -I halbiere.py <kit.glb>          vor dem Packen, auf der frisch gebackenen Datei
import sys, json, struct, numpy as np
p = sys.argv[1]; b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:28 + n + J['buffers'][0]['byteLength']]); getan = 0
TYP = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def lies(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = K[a['type']]; return np.frombuffer(bytes(B), TYP[a['componentType']], a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).copy()
def neu(i, d):
    a = {k: v for k, v in J['accessors'][i].items() if k not in ('min', 'max', 'byteOffset')}; v = {k: w for k, w in J['bufferViews'][a['bufferView']].items() if k in ('buffer', 'target')}; B.extend(b'\0' * (-len(B) % 4)); r = d.tobytes(); v.update(byteOffset=len(B), byteLength=len(r)); B.extend(r); J['bufferViews'].append(v); a.update(bufferView=len(J['bufferViews']) - 1, count=len(d))
    if 'min' in J['accessors'][i]: a['min'], a['max'] = d.min(0).tolist(), d.max(0).tolist()
    if a['type'] == 'SCALAR': a['componentType'] = {np.dtype(np.uint16): 5123, np.dtype(np.uint32): 5125}[d.dtype]
    J['accessors'].append(a); return len(J['accessors']) - 1
for m in J['meshes']:
    P = []
    for q in m['primitives']:
        A = {k: lies(i) for k, i in q['attributes'].items()}; V = A['POSITION']
        if len(V) <= 65535: P.append(q); continue
        I = lies(q['indices']).reshape(-1, 3).astype(np.int64); h = V[I][:, :, 1].mean(1); lo, hi = h.min(), h.max()
        for _ in range(40):   # Höhe, bei der beide Hälften etwa gleich viele Ecken haben
            s = (lo + hi) / 2; u = len(np.unique(I[h < s])); lo, hi = (s, hi) if u < len(V) / 2 else (lo, s)
        for T in (I[h < s], I[h >= s]):
            e, r = np.unique(T, return_inverse=True); assert len(e) <= 65535, len(e); P.append({**q, 'attributes': {k: neu(i, A[k][e]) for k, i in q['attributes'].items()}, 'indices': neu(q['indices'], r.reshape(-1, 1).astype(np.uint16))}); print(m.get('name'), 'Teil mit', len(e), 'Ecken,', len(T), 'Dreiecken')
        getan += 1
    m['primitives'] = P
if getan:
    B.extend(b'\0' * (-len(B) % 4)); J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(p, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B))
