# Leuchtbild eines Bausatzes säubern: Beim Backen läuft der Rand leuchtender Flächen in die Zwischenräume. Auf schmalen Nachbarflächen (Brettkanten, Drähte) und
# im verkleinerten Bild (Mipmaps) leuchtet dann, was nicht leuchten soll. Hier bleibt nur stehen, was wirklich zu leuchtenden Stoffen gehört, dazu ein Bildpunkt Rand,
# wo kein Nachbar liegt. Welche Fläche welchen Stoff hat, steht in <Gruppe>_stoff.npz (schreibt fein.py beim Backen, auch mit NURLAGE=1 ohne zu backen).
#   python3 -I glutrand.py <kit.glb> <glut.png>        nach dem Backen, vor dem Packen; schreibt das Bild auch ins Kit
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
datei, png = sys.argv[1:3]; f = open(datei, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; J = json.loads(f[20:20 + n]); B = f[28 + n:]
from scipy.spatial import cKDTree
L = np.load(png.replace('_glut.png', '_stoff.npz')); na = L['namen']; UV, ST, weit = [], [], []
def lies(i, t, k): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
def merkmal(E): m = E.mean(1); return np.concatenate([m, np.sqrt(((E - m[:, None]) ** 2).sum(2)).max(1, keepdims=True)], 1)   # Mitte und Größe: unterscheidet dünne Bleche von den Flächen darunter
for m in J['meshes']:
    n_ = m['name'].split('.')[0]; baum = cKDTree(merkmal(L[n_ + '|ecken']))
    for p in m['primitives']:
        ix = lies(p['indices'], {5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[J['accessors'][p['indices']]['componentType']], 1)[:, 0].reshape(-1, 3); d, k = baum.query(merkmal(lies(p['attributes']['POSITION'], np.float32, 3)[ix])); weit.append(d > 0.002); UV.append(lies(p['attributes']['TEXCOORD_0'], np.float32, 2)[ix]); ST.append(L[n_ + '|stoff'][k])
weit = np.concatenate(weit).mean(); assert weit < 0.02, f'Netz und Stoffliste passen nicht zusammen ({weit:.1%} der Dreiecke)'
im = Image.open(png).convert('RGB'); g = np.array(im); W = g.shape[0]; N = 4; T = np.concatenate(UV) % 1.0000001 * W; st = np.concatenate(ST); _, e = np.unique(np.round(T.reshape(-1, 6), 2), axis=0, return_index=True); T, st = T[e], st[e]
e1, e2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]; fl = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2; um = sum(np.linalg.norm(T[:, k] - T[:, k - 1], axis=1) for k in range(3)); dick = 2 * fl / np.maximum(um, 1e-6)   # Inkreis in Bildpunkten
mi = np.clip(T.mean(1).astype(int), 0, W - 1); hell = g.max(2)[mi[:, 1], mi[:, 0]]; glueht = np.zeros(len(na), bool); wort = []
for k in range(len(na)):
    d = st == k; a = d & (dick > 1.5); a = a if a.sum() >= 3 else d & (dick >= np.quantile(dick[d], 0.8)) if d.any() else d; h = hell[a]; glueht[k] = len(h) and (h > 24).mean() > 0.03; wort += [str(na[k])] if glueht[k] else []
def deck(m):   # Flächendeckung je Bildpunkt
    I = Image.new('L', (W * N, W * N)); z = ImageDraw.Draw(I); [z.polygon([(x * N - 0.5, y * N - 0.5) for x, y in t], fill=255) for t in T[m].tolist()]; return np.asarray(I, np.uint8).reshape(W, N, W, N).mean((1, 3)) / 255
gl = glueht[st]; j, x = deck(gl), deck(~gl); dehn = lambda a: np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
bleibt = ((j > 0) & (j >= x)) | (dehn(j > 0) & ~dehn(x > 0)); vorher = (g.max(2) > 12).mean(); g[~bleibt] = 0; im = Image.fromarray(g); s = io.BytesIO(); im.save(s, 'WEBP', quality=92, method=6); neu, out = s.getvalue(), bytearray()
i = next(k for k, q in enumerate(J['images']) if 'glut' in q['name']); ziel = J['images'][i]['bufferView']; assert J['images'][i]['mimeType'] == 'image/webp'
for k, v in enumerate(J['bufferViews']):
    d = neu if k == ziel else B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(out) % 8: out.append(0)
    v['byteOffset'], v['byteLength'] = len(out), len(d); out += d
while len(out) % 4: out.append(0)
J['buffers'][0]['byteLength'] = len(out); t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(datei, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); im.save(png.replace('_glut.png', '_glut_sauber.png'))
print(datei, f'Leuchten: {int(gl.sum())} von {len(gl)} Dreiecken, Bildfläche {vorher:.3f} -> {(g.max(2) > 12).mean():.3f}, {len(neu) // 1024} KB · Stoffe:', ' '.join(wort))
