# Reliefbild eines Bausatzes neu und feiner einbetten: Blender speichert es wie ein Foto, dabei entstehen Kacheln, die im Lampenglanz als eckige Flecken auffallen.
# python3 -I relief.py <kit.glb> <relief.png> <Kante> <Güte>
import io, json, struct, sys
from PIL import Image
datei, png, kante, guete = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
f = open(datei, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; J = json.loads(f[20:20 + n]); B = f[28 + n:]
i = next(k for k, im in enumerate(J['images']) if 'relief' in im['name']); ziel = J['images'][i]['bufferView']
im = Image.open(png).convert('RGB'); im = im.resize((kante, kante), Image.LANCZOS) if im.width != kante else im
s = io.BytesIO(); im.save(s, 'WEBP', quality=guete, method=6, use_sharp_yuv=True); neu, aus = s.getvalue(), bytearray()
for k, v in enumerate(J['bufferViews']):
    d = neu if k == ziel else B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(aus) % 8: aus.append(0)
    v['byteOffset'], v['byteLength'] = len(aus), len(d); aus += d
while len(aus) % 4: aus.append(0)
J['buffers'][0]['byteLength'] = len(aus); t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(datei, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(aus)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(aus), 0x004E4942) + bytes(aus))
print(datei, 'Relief', kante, len(neu) // 1024, 'KB')
