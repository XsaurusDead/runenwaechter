# Manifest für das Zusatz-Kit des Hub-Schlosses (Bibliothek mit Empore, Laden, Zimmer). Die übrigen Möbel kommen aus dem Kit der Ebene 1.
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
# Gemütliches aus dem Paket „House Interior“ von Quaternius (CC0, GLB-Spiegel): Kamin, Sessel, runder Tisch, Vorhänge, Zimmerpflanzen
H = S + '/raw/idx-quaternius-showcase/public/glb/house_interior_pack'
for n, name in [('Fireplace', 'Kamin'), ('Couch_Small1', 'Sessel'), ('Table_RoundSmall', 'Tisch_Rund'), ('Curtains_Double', 'Vorhang'),
                ('Houseplant_1', 'Pflanze_1'), ('Houseplant_3', 'Pflanze_3'), ('Houseplant_4', 'Pflanze_4'), ('Houseplant_6', 'Pflanze_6'), ('Houseplant_7', 'Pflanze_7'), ('Houseplant_8', 'Pflanze_8')]:
    f = f'{H}/{n}.glb'
    assert os.path.exists(f), f
    items.append({'name': name, 'src': f})
usd('FantasyPropsMegaKit', 'Banner1Cloth Banner2Cloth WorkbenchDrawers Bottle_1 CageSmall BookGroupSmall_3'.split())
man = {'out': f'{OUT}/hub.glb', 'maxtex': 512, 'imgfmt': 'WEBP', 'items': items}
json.dump(man, open(f'{OUT}/hub.manifest.json', 'w'))
print(len(items), 'Modelle')
