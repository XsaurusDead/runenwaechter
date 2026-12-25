# Dunkler Kern in den Türblättern: Zwischen den Brettern sind 8 mm Luft, durch die man sonst hindurchsieht. Legt in SB_Fluegel und SB_Blatt eine beidseitige Platte in die Mitte,
# mit einem Bildpunkt aus der dunkelsten Holzfuge des Blatts.   python3 -I tuerkern.py <kit.glb> <SB_farbe.png>
import sys, json, struct, math, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
def bogen(w, k, s, n=10): h = s - k; R = (w * w + h * h) / (2 * w); L = [(-(math.sqrt(R * R - (h * i / n) ** 2) - (R - w)), k + h * i / n) for i in range(n)] + [(0.0, s)]; return L
def umriss(n):   # Umriss des Blatts (bau.py: tuerblatt), 8 mm nach innen
    e = 0.008
    if n == 'SB_Fluegel': L = [(max(e, x + 0.945 + e * 0.5), z - (e * 1.5 if z > 2.001 else 0)) for x, z in bogen(0.945, 2.0, 2.95)]; return [(e, 0.03)] + L[:-1] + [(0.936, 2.95 - 0.02), (0.936, 0.03)]
    L = [(x, z - (e * 1.5 if z > 1.801 else 0)) for x, z in bogen(0.595 - e, 1.80, 2.45)]; return [(L[0][0] + 0.595, 0.03)] + [(x + 0.595, z) for x, z in L] + [(0.595 - x, z) for x, z in L[-2::-1]] + [(0.595 - L[0][0], 0.03)]
p, bild = sys.argv[1:3]; b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:28 + n + J['buffers'][0]['byteLength']])
if J['asset'].get('extras', {}).get('tuerkern'): sys.exit(print('Türkern liegt schon drin'))
F = np.asarray(Image.open(bild).convert('RGB')).astype(np.float32).mean(2); H, W = F.shape
def lies(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(bytes(B), t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
def schreib(i, d):
    a = J['accessors'][i]; v = dict(J['bufferViews'][a['bufferView']]); B.extend(b'\0' * (-len(B) % 4)); v['byteOffset'] = len(B); r = d.tobytes(); v['byteLength'] = len(r); B.extend(r); J['bufferViews'].append(v); a['bufferView'] = len(J['bufferViews']) - 1; a['byteOffset'] = 0; a['count'] = len(d)
    if 'min' in a: a['min'], a['max'] = d.min(0).tolist(), d.max(0).tolist()
for N in J['nodes']:
    if N['name'] not in ('SB_Fluegel', 'SB_Blatt'): continue
    q = J['meshes'][N['mesh']]['primitives'][0]; A = q['attributes']; P, Nn, U, I = (lies(k).copy() for k in (A['POSITION'], A['NORMAL'], A['TEXCOORD_0'], q['indices'])); k = 3
    X = np.clip((U[:, 0] * W).astype(int), k, W - k - 1); Y = np.clip((U[:, 1] * H).astype(int), k, H - k - 1); hell = np.array([F[y - k:y + k + 1, x - k:x + k + 1].max() for x, y in zip(X, Y)]); j = int(np.argmin(hell)); K = umriss(N['name']); m = len(K)
    V = np.array([(x, z, 0.0) for x, z in K], np.float32); a = len(P); D = [(0, i, i + 1) for i in range(1, m - 1)]   # Umriss ist konvex; Mitte des Blatts: Tiefe 0
    fl = sum((K[i][0] * K[(i + 1) % m][1] - K[(i + 1) % m][0] * K[i][1]) for i in range(m)); vorn = D if fl > 0 else [t[::-1] for t in D]
    I2 = np.array([[a + t for t in d] for d in vorn] + [[a + m + t for t in d[::-1]] for d in vorn], I.dtype).reshape(-1, 1)
    schreib(A['POSITION'], np.concatenate([P, V, V])); schreib(A['NORMAL'], np.concatenate([Nn, np.tile(np.float32([[0, 0, 1]]), (m, 1)), np.tile(np.float32([[0, 0, -1]]), (m, 1))])); schreib(A['TEXCOORD_0'], np.concatenate([U, np.tile(U[j], (2 * m, 1))])); schreib(q['indices'], np.concatenate([I, I2]))
    print(N['name'], 'Kern', len(I2) // 3, 'Dreiecke, Bildpunkt', X[j], Y[j], 'Helligkeit', round(float(hell[j])))
J['asset'].setdefault('extras', {})['tuerkern'] = 1; J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); B.extend(b'\0' * (-len(B) % 4))
open(p, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + bytes(B))
