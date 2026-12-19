# Manifest für das Zusatz-Kit des Hub-Schlosses (Bibliothek, Laden, Zimmer). Die übrigen Möbel kommen aus dem Kit der Ebene 1.
import os, json
S = os.environ.get('RW_ASSETS', '_work')
Q = S + '/raw/idx-quaternius-stage/models'
OUT = S + '/kits'
os.makedirs(OUT, exist_ok=True)
items = []
def usd(pack, names, prefix='S_', dec=None, rename=None):
    for n in names:
        f = f'{Q}/{pack}/{prefix}{n}.usda'
        assert os.path.exists(f), f
        it = {'name': (rename or '{}').format(n), 'src': f}
        if dec: it['decimate'] = dec
        items.append(it)
usd('FantasyPropsMegaKit', 'ShelfArch SmallBottles_1 BookGroupMedium_2 BookGroupMedium_3 BookGroupSmall_1 BookGroupSmall_2 BookStack_2 Chalice Workbench PegRack'.split())
usd('FantasyPropsMegaKit', ['CandleStickStand'], dec=0.3)
usd('FantasyPropsMegaKit', ['ShelfSmallBottles'], dec=0.4)
# vereinfachte Fassungen der Möbel, die im Schloss sehr oft vorkommen
usd('FantasyPropsMegaKit', ['Bookcase_2'], dec=0.3, rename='{}_hub')
usd('FantasyPropsMegaKit', ['Chandelier', 'CandleStickTriple'], dec=0.38, rename='{}_hub')
usd('MedievalDungeon', 'CandelabrumTall BookOpen'.split(), rename='MD_{}')
usd('ModularDungeon', 'Pedestal2 Chair'.split(), rename='D_{}')
man = {'out': f'{OUT}/hub.glb', 'maxtex': 512, 'imgfmt': 'WEBP', 'items': items}
json.dump(man, open(f'{OUT}/hub.manifest.json', 'w'))
print(len(items), 'Modelle')
