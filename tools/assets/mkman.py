# Erzeugt Manifest-Dateien für kit.py
import os, json, sys, glob
S = os.environ.get('RW_ASSETS', '_work')
Q = S + '/raw/idx-quaternius-stage/models'
OUT = S + '/kits'
os.makedirs(OUT, exist_ok=True)
def usd_pack(pack, out, maxtex=1024, only=None, imgfmt='AUTO'):
    items = []
    for f in sorted(os.listdir(f'{Q}/{pack}')):
        if not f.endswith('.usda') or 'FBX' in f: continue
        n = f[:-5]
        n = n[2:] if n.startswith('S_') else n[3:] if n.startswith('SK_') else n
        if only and n not in only: continue
        items.append({'name': n, 'src': f'{Q}/{pack}/{f}'})
    json.dump({'out': f'{OUT}/{out}.glb', 'maxtex': maxtex, 'imgfmt': imgfmt, 'items': items}, open(f'{OUT}/{out}.manifest.json', 'w'))
    print(out, len(items))
usd_pack('MedievalVillageMegaKit', 'village')
usd_pack('FantasyPropsMegaKit', 'props')
usd_pack('UltimateModularRuins', 'ruins', 512)
usd_pack('ModularDungeon', 'dungeon', 512)
usd_pack('MedievalDungeon', 'meddungeon', 512)
# Natur: Original-glTF
N = S + '/raw/idx-tilakverse-assets/quaternius/stylized-nature-megakit/glTF'
items = [{'name': os.path.basename(f)[:-5], 'src': f} for f in sorted(glob.glob(N + '/*.gltf'))]
json.dump({'out': f'{OUT}/nature.glb', 'maxtex': 1024, 'items': items}, open(f'{OUT}/nature.manifest.json', 'w'))
print('nature', len(items))
