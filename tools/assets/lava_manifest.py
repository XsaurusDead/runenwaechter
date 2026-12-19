# Manifeste für die Kreaturen der Ebene 3 (Lavahalle): Endboss (Dämon) und Diener (Blauer Dämon).
# Quelle: Quaternius „Ultimate Monsters“ (CC0) mit Animationen. Danach je Manifest: python3 -I kit.py -- <manifest>
import os, json
S = os.environ.get('RW_ASSETS', '_work')
SRC = S + '/raw/descent-3d-assets/models'
OUT = os.environ.get('RW_OUT', 'v2/assets/creatures')
os.makedirs(S + '/kits', exist_ok=True)
ANIMS = ['Idle', 'Walk', 'Run', 'Punch', 'Weapon', 'Death', 'HitReact', 'Jump', 'Wave', 'Duck']
for key, model in (('demon', 'Demon'), ('imp', 'BlueDemon')):
    src = f'{SRC}/{model}.gltf'
    assert os.path.exists(src), src
    man = {'out': f'{OUT}/{key}.glb', 'maxtex': 512, 'imgfmt': 'WEBP', 'anims': ANIMS, 'items': [{'name': model, 'src': src}]}
    json.dump(man, open(f'{S}/kits/{key}.manifest.json', 'w'))
    print('Manifest', key)
