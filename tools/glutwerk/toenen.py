# Stoffe im fertig gebackenen Kit umfärben, ohne neu zu backen: Grundfarbe und Leuchtbild der genannten Stoffe werden je Kanal mit einem Faktor malgenommen (0–255, wie im Bild).
# Lief für das Kit in assets/ einmal mit: lavas:.42,.32,.25:1,.72,.42 lavaf:.45,.36,.28:1,.74,.42 wende:glasi  Dieselben Werte stehen inzwischen in glutstoffe.py und glut.py, nach neuem Backen also nicht noch einmal.
# Welche Fläche welchen Stoff hat, steht in <Gruppe>_stoff.npz (schreibt fein.py beim Backen). Danach packe.sh. Zweimal laufen lassen färbt zweimal: vorher aus dem Backordner sichern.
#   python3 -I toenen.py <kit.glb> <Gruppe_farbe-Ordner> stoff:r,g,b:r,g,b … wende:<Stoff>        erst Grundfarbe, dann Leuchten
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
datei, ordner = sys.argv[1:3]; W_ = {}
UM = [q[6:] for q in sys.argv[3:] if q.startswith('wende:')]   # wende:<Stoff> = Flächen dieses Stoffs umdrehen (Innenseite nach vorn)
for q in sys.argv[3:]:
    if q.startswith('wende:'): continue
    n, a, b = q.split(':'); W_[n] = [np.array([float(x) for x in t.split(',')], np.float32) for t in (a, b)]
f = open(datei, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; J = json.loads(f[20:20 + n]); B = bytearray(f[28 + n:]); L = np.load(ordner + '/HG_stoff.npz'); na = [str(x) for x in L['namen']]; T = {k: [] for k in W_}
def lies(i, t, k): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return np.frombuffer(bytes(B), t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
def merkmal(E): m = E.mean(1); return np.concatenate([m, np.sqrt(((E - m[:, None]) ** 2).sum(2)).max(1, keepdims=True)], 1)
for m in J['meshes']:
    n_ = m['name'].split('.')[0]; baum = cKDTree(merkmal(L[n_ + '|ecken']))
    for p in m['primitives']:
        ix = lies(p['indices'], {5123: np.uint16, 5125: np.uint32}[J['accessors'][p['indices']]['componentType']], 1)[:, 0].reshape(-1, 3); st = L[n_ + '|stoff'][baum.query(merkmal(lies(p['attributes']['POSITION'], np.float32, 3)[ix]))[1]]; uv = lies(p['attributes']['TEXCOORD_0'], np.float32, 2)[ix]
        for k in W_: T[k].append(uv[st == na.index(k)])
        w = np.isin(st, [na.index(k) for k in UM])
        if w.any():
            typ = {5123: np.uint16, 5125: np.uint32}[J['accessors'][p['indices']]['componentType']]; q = J['accessors'][p['indices']]; o = J['bufferViews'][q['bufferView']].get('byteOffset', 0) + q.get('byteOffset', 0); neu_ = ix.copy(); neu_[w] = neu_[w][:, ::-1]; B[o:o + neu_.size * neu_.itemsize] = neu_.astype(typ).tobytes()
            q = J['accessors'][p['attributes']['NORMAL']]; o = J['bufferViews'][q['bufferView']].get('byteOffset', 0) + q.get('byteOffset', 0); N_ = lies(p['attributes']['NORMAL'], np.float32, 3).copy(); e = np.unique(ix[w]); N_[e] *= -1; B[o:o + N_.nbytes] = N_.tobytes(); print(n_, int(w.sum()), 'Dreiecke gewendet')
neu = {}
def faerbe(g, nr):
    g = g.astype(np.float32); W = g.shape[0]
    for k, w in W_.items():
        I = Image.new('L', (W, W)); z = ImageDraw.Draw(I); [z.polygon([(x * W - .5, y * W - .5) for x, y in t], fill=255) for t in np.concatenate(T[k]).tolist()]; d = np.asarray(I.filter(ImageFilter.MaxFilter(5))) > 0; g[d] *= w[nr]; print(k, 'Farbe' if not nr else 'Leuchten', f'{d.mean():.4f} der Fläche')
    return np.clip(g + .5, 0, 255).astype(np.uint8)
for i, q in enumerate(J['images']):
    nr = 1 if 'glut' in q['name'] else 0 if 'farbe' in q['name'] else None
    if nr is None: continue
    v = J['bufferViews'][q['bufferView']]; im = Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])); s = io.BytesIO(); fertig = Image.fromarray(faerbe(np.array(im.convert('RGB')), nr)); fertig.save(s, 'WEBP', quality=95, method=5) if q['mimeType'] == 'image/webp' else fertig.save(s, 'PNG' if q['mimeType'].endswith('png') else 'JPEG', **({} if q['mimeType'].endswith('png') else dict(quality=95))); neu[q['bufferView']] = s.getvalue()
p = ordner + '/HG_glut.png'; Image.fromarray(faerbe(np.array(Image.open(p).convert('RGB')), 1)).save(p); out = bytearray()
for k, v in enumerate(J['bufferViews']):
    d = neu.get(k) or B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(out) % 8: out.append(0)
    v['byteOffset'], v['byteLength'] = len(out), len(d); out += d
while len(out) % 4: out.append(0)
J['buffers'][0]['byteLength'] = len(out); t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(datei, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); print(datei, len(neu), 'Bilder')
