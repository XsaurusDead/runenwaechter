# Kleiner GLB-Schreiber
import json, struct, numpy as np
CT = {'f4': 5126, 'u4': 5125, 'u2': 5123, 'u1': 5121}; TY = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}
class Glb:
    def __init__(s): s.J = {'asset': {'version': '2.0', 'generator': 'Runenwaechter Eichbart'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'buffers': [{}]}; s.B = bytearray()
    def sicht(s, b, ziel=None):
        while len(s.B) % 4: s.B.append(0)
        s.J['bufferViews'].append({'buffer': 0, 'byteOffset': len(s.B), 'byteLength': len(b), **({'target': ziel} if ziel else {})}); s.B += b; return len(s.J['bufferViews']) - 1
    def feld(s, a, ziel=None, grenzen=False, norm=False):
        a = np.ascontiguousarray(a); n = 1 if a.ndim == 1 else a.shape[1]; k = a.dtype.str[1:]; q = {'bufferView': s.sicht(a.tobytes(), ziel), 'componentType': CT[k], 'count': len(a), 'type': TY[n]}
        if norm: q['normalized'] = True
        if grenzen: b = a.reshape(len(a), n); q['min'] = [float(x) for x in b.min(0)]; q['max'] = [float(x) for x in b.max(0)]
        s.J['accessors'].append(q); return len(s.J['accessors']) - 1
    def bild(s, daten, mime, name): v = s.sicht(daten); s.J.setdefault('images', []).append({'name': name, 'mimeType': mime, 'bufferView': v}); return len(s.J['images']) - 1
    def schreibe(s, datei):
        while len(s.B) % 4: s.B.append(0)
        s.J['buffers'][0]['byteLength'] = len(s.B); j = json.dumps(s.J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(datei, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(s.B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(s.B), b'BIN\0') + bytes(s.B))
def roh(datei, netze):   # [(name, v, f, n, farbe)] zum schnellen Ansehen
    g = Glb(); g.J['materials'] = []
    for name, v, f, n, c in netze:
        g.J['materials'].append({'pbrMetallicRoughness': {'baseColorFactor': [*c, 1], 'metallicFactor': 0, 'roughnessFactor': 0.8}}); g.J['meshes'].append({'primitives': [{'attributes': {'POSITION': g.feld(v.astype('f4'), 34962, True), 'NORMAL': g.feld(n.astype('f4'), 34962)}, 'indices': g.feld(f.reshape(-1).astype('u4'), 34963), 'material': len(g.J['materials']) - 1}]}); g.J['nodes'].append({'name': name, 'mesh': len(g.J['meshes']) - 1}); g.J['scenes'][0]['nodes'].append(len(g.J['nodes']) - 1)
    g.schreibe(datei)
