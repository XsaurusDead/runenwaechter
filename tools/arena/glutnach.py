# Leuchtbild einer Kampfarena nachziehen: Blender backt die Glut mit wenigen Strahlen und halber Kantenlänge, Runen und Adern haben darum Treppen.
# Das Farbbild zeigt dieselben Formen glatt und doppelt so fein; ein geführter Filter überträgt seine Kanten auf das Leuchtbild.
# Aufruf: python3 glutnach.py <Nr> … (nach packe.sh). Ändert nur das Bild „glut“ in v2/assets/arena/a<Nr>.glb und a<Nr>_mobil.glb. Braucht numpy, scipy, Pillow.
import io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter, uniform_filter
# Arenen mit genau einer kühlen Glutfarbe (Runen, Kristalle): Wo das Farbbild Grün oder Türkis zeigt, gilt der häufigste kräftige Ton, wo es grau ist, leuchtet nichts
KUEHL = {'1': lambda f: f[..., 1] - f[..., 0] > 0.02, '3': lambda f: np.minimum(f[..., 1], f[..., 2]) - f[..., 0] > 0.05}
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../v2/assets/arena/')

def lies(datei):
    b = open(datei, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + l]), b[28 + l:]
def bild(J, B, art): i = next(i for i in J['images'] if i['name'].endswith('_' + art)); v = J['bufferViews'][i['bufferView']]; return i['bufferView'], Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB')
def ersetze(datei, J, B, nr, daten):   # Bilder liegen hinter den Netzen; alles ab dem getauschten rückt nach
    ab = J['bufferViews'][nr]['byteOffset']; hinten = sorted((i for i, v in enumerate(J['bufferViews']) if v.get('buffer', 0) == 0 and 'extensions' not in v and v['byteOffset'] >= ab), key=lambda i: J['bufferViews'][i]['byteOffset'])
    assert all(v['extensions']['EXT_meshopt_compression']['byteOffset'] < ab for v in J['bufferViews'] if 'extensions' in v); aus = bytearray(B[:ab])
    for i in hinten: v = J['bufferViews'][i]; d = daten if i == nr else B[v['byteOffset']:v['byteOffset'] + v['byteLength']]; v['byteOffset'], v['byteLength'] = len(aus), len(d); aus += d; aus += b'\0' * (-len(aus) % 4)
    J['buffers'][0]['byteLength'] = len(aus); j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    open(datei, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(aus)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(aus), b'BIN\0') + aus)

def gefuehrt(I, p, r, eps):   # He et al.: p örtlich als lineare Funktion der drei Farben von I
    k = lambda x: uniform_filter(x, size=(2 * r + 1, 2 * r + 1) + (1,) * (x.ndim - 2), mode='nearest'); mI, mp = k(I), k(p)
    kov = k(I[..., :, None] * p[..., None, :]) - mI[..., :, None] * mp[..., None, :]; var = k(I[..., :, None] * I[..., None, :]) - mI[..., :, None] * mI[..., None, :]
    a = np.linalg.solve(var + eps * np.eye(3, dtype=np.float32), kov); b = mp - np.einsum('...ij,...i->...j', a, mI); return np.einsum('...ij,...i->...j', k(a), I) + k(b)

for nr in sys.argv[1:]:
    J, B = lies(O + f'a{nr}.glb'); i, glut = bild(J, B, 'glut'); farbe = np.asarray(bild(J, B, 'farbe')[1], np.float32) / 255; H, W = farbe.shape[:2]
    G = np.asarray(glut.resize((W, H), Image.BICUBIC), np.float32) / 255; aus = np.zeros_like(G); K, rand = 512, 12
    for y in range(0, H, K):
        for x in range(0, W, K):
            y0, y1, x0, x1 = max(0, y - rand), min(H, y + K + rand), max(0, x - rand), min(W, x + K + rand); p = G[y0:y1, x0:x1]
            if p.max() < 0.02: continue
            q = gefuehrt(farbe[y0:y1, x0:x1], p, 3, 6e-4); aus[y:y + K, x:x + K] = q[y - y0:y - y0 + K, x - x0:x - x0 + K]
    aus *= np.clip((maximum_filter(G.max(2), size=5) - 0.03) / 0.05, 0, 1)[..., None]   # nur wo schon Glut war
    # Dünne Linien haben im gespeicherten Bild ihre Farbe verloren (Farbe liegt dort nur halb so fein vor): Farbton der kräftigsten Punkte ringsum übernehmen,
    # erst aus der Nähe, dann aus größerem Umkreis, dort aber nur, wenn das Farbbild an der Stelle denselben Farbton zeigt
    hell = aus.max(2); ton = aus / np.maximum(hell, 1e-4)[..., None]; da = hell > 0.02; bunt = lambda t: t - t.mean(2, keepdims=True); norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-4)
    for weite in (25, 129):
        satt = 1 - ton.min(2); gew = (satt ** 4 * hell)[..., None]; k = lambda x: uniform_filter(x, size=(weite, weite, 1), mode='constant'); mittel = k(ton * gew) / np.maximum(k(gew), 1e-6); mittel /= np.maximum(mittel.max(2), 1e-4)[..., None]
        f = np.clip((1 - mittel.min(2) - satt) / 0.20, 0, 1) * np.clip((0.46 - satt) / 0.12, 0, 1) * (np.clip(((bunt(farbe) * norm(bunt(mittel))).sum(2) - 0.03) / 0.04, 0, 1) if weite > 25 else 1); ton = np.where((f > 0)[..., None], ton * (1 - f[..., None]) + mittel * f[..., None], ton)
    if nr in KUEHL:
        gruen = uniform_filter(KUEHL[nr](farbe).astype(np.float32), 5); kraeftig = da & (gruen > 0.9) & (hell > 0.5) & (ton.min(2) < 0.55); rein = np.median(ton[kraeftig], axis=0); rein /= rein.max(); print('Glutfarbe', (rein * 255).round()); f = np.clip((gruen - 0.15) / 0.35, 0, 1)[..., None]; ton = ton * (1 - f) + rein * f
        if nr == '3': grau = uniform_filter(1 - farbe.min(2) / np.maximum(farbe.max(2), 1e-3), 7); hell = hell * np.where((ton[..., 2] > ton[..., 0]) & (grau < 0.24), np.clip((grau - 0.17) / 0.07, 0, 1), 1)   # Schein der Nachbarn auf grauem Stein
    aus = np.where(da[..., None], hell[..., None] * ton, aus)
    neu = Image.fromarray((np.clip(aus, 0, 1) * 255 + 0.5).astype(np.uint8))
    for anh in ('', '_mobil'):
        J, B = lies(O + f'a{nr}{anh}.glb'); i, alt = bild(J, B, 'glut'); s = io.BytesIO(); klein = neu.resize(alt.size, Image.BOX); klein.save(s, 'WEBP', lossless=True, quality=90, method=6)
        if len(s.getvalue()) > 200000: s = io.BytesIO(); klein.save(s, 'WEBP', quality=90, method=6)   # sonst verlustfrei: dünne Linien behalten ihre Farbe
        n = os.path.getsize(O + f'a{nr}{anh}.glb'); ersetze(O + f'a{nr}{anh}.glb', J, B, i, s.getvalue()); print(f'a{nr}{anh}: Leuchtbild {alt.size[0]}², Datei {n / 1024:.0f} → {os.path.getsize(O + f"a{nr}{anh}.glb") / 1024:.0f} KB')
