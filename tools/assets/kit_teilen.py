# Teilt das Möbel-Kit des Schlosses: was die Räume brauchen, bleibt im Hauptkit, was nur die Häuser im Grasland brauchen, kommt in ein Zusatzkit ohne Bilder
# (geladen mit Ebene 1), was nirgends mehr steht, fällt weg. Netze werden nur umsortiert, nicht neu gepackt. Dazu die passenden _fern.bin und _rueck.bin.
#   python3 -I kit_teilen.py <Ordner mit den vollständigen Kits> <Zielordner> mondschloss_mobil mondschloss
import json, os, struct, sys

HAUS = ['Fernrohr', 'Potion_4', 'BookGroupSmall_1', 'BookGroupSmall_2', 'BookGroupSmall_3', 'Feder', 'PegRack', 'ShelfArch', 'Chalice', 'Schilderkette',
        'BedTwin1', 'Cabinet', 'Chair_1', 'ColumnRound', 'ArchGothic', 'Banner_1', 'Banner_2']
WEG = ['Deckenbalken', 'Kuppelgesims', 'Bilderrahmen_Leiste', 'Bilderrahmen_Ecke', 'Haendler_Koerper', 'Haendler_Kopf', 'Handlauf', 'Schild', 'Banner1Cloth', 'Banner2Cloth', 'Vorhang',
       'Wandpfosten', 'Fensterrahmen', 'Kerzenstumpf', 'Stabhalter', 'CoinPile', 'Gelaenderstab', 'Gelaenderpfosten', 'Chandelier_hub', 'Treppenstufe', 'Wegweiser', 'Bookcase_2_hub_C',
       'Bookcase_2_hub_D', 'Kuppelringe', 'Kuppelrippe']
MO = lambda L: {'MO_' + n for n in L}

def lese(p):
    d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = 20 + n; m = struct.unpack('<I', d[b:b + 4])[0]; return j, d[b + 8:b + 8 + m]

def schreibe(p, j, B):
    J = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); J += b' ' * (-len(J) % 4); B += b'\0' * (-len(B) % 4)
    t = p + '.neu'; open(t, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(B)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(B), 0x004E4942) + B); os.replace(t, p)

def auszug(j, B, nimm, bilder):
    q = {k: v for k, v in j.items() if k not in ('nodes', 'meshes', 'accessors', 'bufferViews', 'images', 'textures', 'samplers', 'materials', 'scenes', 'buffers')}
    N, M, A, V, bin_, lang = [], [], [], [], bytearray(), 0; km, ka, kv = {}, {}, {}
    def view(i):
        nonlocal lang
        if i in kv: return kv[i]
        v = json.loads(json.dumps(j['bufferViews'][i])); e = v.get('extensions', {}).get('EXT_meshopt_compression'); s = e or v
        while len(bin_) % 4: bin_.append(0)
        a = s.get('byteOffset', 0); bin_.extend(B[a:a + s['byteLength']]); s['byteOffset'] = len(bin_) - s['byteLength']
        if e: lang += -lang % 4; v['byteOffset'] = lang; lang += v['byteLength']
        V.append(v); kv[i] = len(V) - 1; return kv[i]
    def acc(i):
        if i not in ka: a = dict(j['accessors'][i]); a['bufferView'] = view(a['bufferView']); A.append(a); ka[i] = len(A) - 1
        return ka[i]
    def mesh(i):
        if i not in km:
            m = json.loads(json.dumps(j['meshes'][i]))
            for p in m['primitives']: p['attributes'] = {k: acc(a) for k, a in p['attributes'].items()}; p['indices'] = acc(p['indices'])
            M.append(m); km[i] = len(M) - 1
        return km[i]
    def knoten(i):
        n = dict(j['nodes'][i]); k = len(N); N.append(n)
        if 'mesh' in n: n['mesh'] = mesh(n['mesh'])
        if 'children' in n: n['children'] = [knoten(c) for c in n['children']]
        return k
    mats = json.loads(json.dumps(j['materials']))
    if bilder: q['images'] = [{**b, 'bufferView': view(b['bufferView'])} for b in j['images']]; q['textures'] = j['textures']; q['samplers'] = j.get('samplers', [])
    else:
        for m in mats:
            m.pop('normalTexture', None); m.pop('emissiveTexture', None); m['pbrMetallicRoughness'].pop('baseColorTexture', None)
        for k in ('extensionsUsed', 'extensionsRequired'): q[k] = [x for x in q[k] if x != 'EXT_texture_webp']
    wurzeln = [knoten(i) for i in j['scenes'][0]['nodes'] if nimm(j['nodes'][i]['name'])]
    q.update(scenes=[{'nodes': wurzeln}], nodes=N, meshes=M, accessors=A, bufferViews=V, materials=mats, buffers=[{'byteLength': len(bin_) + (-len(bin_) % 4)}, {'byteLength': lang, 'extensions': {'EXT_meshopt_compression': {'fallback': True}}}])
    return q, bytes(bin_)

# Kopf (JSON) und 16-Bit-Listen; Anfang/Länge-Paare stehen ab Feld 4
def listen(p, nimm):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; K = json.loads(b[4:4 + n]); I = b[4 + n:]; O, D = [], bytearray()
    for e in K:
        if not nimm(e[0]): continue
        e = list(e)
        for k in range(4, len(e) - 1, 2):
            if e[k] is None or e[k] < 0 or not e[k + 1]: continue
            a = len(D) // 2; D += I[e[k] * 2:(e[k] + e[k + 1]) * 2]; e[k] = a
        O.append(e)
    J = json.dumps(O, separators=(',', ':')).encode(); J += b' ' * (-(4 + len(J)) % 4); return struct.pack('<I', len(J)) + J + bytes(D)

if __name__ == '__main__':
    von, nach, kits = sys.argv[1], sys.argv[2], sys.argv[3:]
    for k in kits:
        j, B = lese(f'{von}/{k}.glb'); alle = {j['nodes'][i]['name'] for i in j['scenes'][0]['nodes']}; fehlt = (MO(HAUS) | MO(WEG)) - alle
        if fehlt: print(k, 'kennt nicht:', sorted(fehlt))
        haus, weg = MO(HAUS), MO(WEG); T = {k: lambda n: n not in haus and n not in weg, k.replace('mondschloss', 'mondschloss_haus'): lambda n: n in haus}
        for z, nimm in T.items():
            q, D = auszug(j, B, nimm, z == k); schreibe(f'{nach}/{z}.glb', q, D); print(z, len(q['scenes'][0]['nodes']), 'Bausteine', round(os.path.getsize(f'{nach}/{z}.glb') / 1e6, 2), 'MB', end=' ')
            for x in ('fern', 'rueck'):
                if os.path.exists(f'{von}/{k}_{x}.bin'): b = listen(f'{von}/{k}_{x}.bin', nimm); t = f'{nach}/{z}_{x}.bin'; open(t + '.neu', 'wb').write(b); os.replace(t + '.neu', t); print(x, round(len(b) / 1e6, 2), end=' ')
            print()
