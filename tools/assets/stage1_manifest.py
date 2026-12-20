# Manifest für das Kit der Ebene 1 (Grasland)
import os, json, glob
S = os.environ.get('RW_ASSETS', '_work')
Q = S + '/raw/idx-quaternius-stage/models'
N = S + '/raw/idx-tilakverse-assets/quaternius/stylized-nature-megakit/glTF'
OUT = S + '/kits'
os.makedirs(OUT, exist_ok=True)
items = []
def usd(pack, names, prefix='S_', dec=None, keep=()):
    for n in names:
        f = f'{Q}/{pack}/{prefix}{n}.usda'
        assert os.path.exists(f), f
        it = {'name': n, 'src': f}
        if dec and n not in keep: it['decimate'] = dec
        items.append(it)
import re
TREE = re.compile('Tree|Pine|Birch|Cherry|TallThick')
def nat(names):
    for n in names:
        dec = None
        if isinstance(n, tuple): n, dec = n
        f = f'{N}/{n}.gltf'
        assert os.path.exists(f), f
        it = {'name': n, 'src': f}
        if dec: it['decimate'] = dec
        if dec and TREE.search(n): it['weld'] = True; it['trunk'] = 0.2
        if dec and re.search('Rock|Pebble|Mushroom', n): it['weld'] = True   # sonst zerfallen die Steine beim Vereinfachen in Scherben
        items.append(it)
nat([('CommonTree_1', 0.22), ('CommonTree_3', 0.36), ('CommonTree_5', 0.4), ('CommonTree_2', 0.22), ('Birch_1', 0.2), ('Birch_4', 0.22), ('Pine_1', 0.32), ('Pine_3', 0.25), ('Pine_5', 0.7), ('CherryBlossom_1', 0.14), ('TwistedTree_1', 0.18), ('DeadTree_1', 0.3), ('DeadTree_3', 0.3),
     ('Bush_Common', 0.6), ('Bush_Common_Flowers', 0.5), ('Bush_Large', 0.6), 'Bush_Long_1', 'Grass_Common_Short', 'Grass_Common_Tall', ('Grass_Wispy_Short', 0.65), ('Grass_Wide_Short', 0.75), ('Grass_Wheat', 0.5),
     ('Flower_1_Group', 0.35), ('Flower_2_Group', 0.35), ('Flower_3_Group', 0.4), ('Flower_4_Group', 0.3), ('Flower_7_Group', 0.4), ('Flower_3_Single', 0.6), 'Flower_1_Single', ('Clover_1', 0.6), 'Fern_1', 'Plant_1', 'Plant_7_Big', ('Plant_1_Big', 0.6),
     ('Mushroom_Common', 0.5), ('Mushroom_RedCap', 0.5), 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', ('Rock_Big_1', 0.5), ('Rock_Big_2', 0.5),
     ('RockPath_Round_Small_1', 0.3), ('RockPath_Round_Small_2', 0.3), ('RockPath_Square_Small_1', 0.35), ('RockPath_Square_Small_2', 0.45), 'Pebble_Round_1', 'Pebble_Square_3'])
# Mehr Arten für die Quest 3: weitere Bäume, Pflanzen und Steine
nat([('CommonTree_4', 0.3), ('Birch_2', 0.2), ('Pine_2', 0.3), ('Pine_4', 0.3), ('GiantPine_1', 0.22), ('GiantPine_3', 0.22), ('TallThick_1', 0.22), ('TallThick_3', 0.22), ('CherryBlossom_2', 0.14), ('TwistedTree_2', 0.18), ('DeadTree_2', 0.3),
     ('Bush_Large_Flowers', 0.6), ('Bush_Long_2', 0.16), 'Fern_2', ('Flower_2_Single', 0.6), ('Flower_4_Single', 0.35), 'Flower_6', 'Flower_6_2', ('Flower_7_Single', 0.6), ('Grass_Wide_Tall', 0.65), ('Grass_Wispy_Tall', 0.6), ('Mushroom_Laetiporus', 0.2), ('Mushroom_Oyster', 0.3),
     ('Plant_2', 0.5), ('Plant_3', 0.45), ('Plant_5', 0.45), 'Plant_6', ('Clover_2', 0.45), 'Rock_Medium_4', 'Pebble_Round_2', 'Pebble_Square_1', ('RockPath_Round_Wide', 0.2), ('RockPath_Square_Wide', 0.28)])
# Stark vereinfachte Bäume für den Waldrand außerhalb der begehbaren Karte (dort kommt man nie nah heran)
for n, ratio in [('CommonTree_1', 0.06), ('CommonTree_3', 0.09), ('CommonTree_5', 0.1), ('Pine_1', 0.1), ('Pine_3', 0.08), ('Pine_5', 0.12), ('Birch_1', 0.06)]:
    items.append({'name': n + '_rand', 'src': f'{N}/{n}.gltf', 'decimate': ratio, 'trunk': 0.04, 'weld': True})
# Fern-Varianten: dieselben Bäume und Gräser mit wenigen Dreiecken. Das Spiel zeigt sie ab etwa 70 m (Gras ab 30 m),
# so bleibt alles bis zum Horizont sichtbar, ohne dass die Quest 3 jeden Ast in voller Auflösung zeichnen muss.
for n, ratio in [('CommonTree_1', 0.12), ('CommonTree_2', 0.12), ('CommonTree_3', 0.2), ('CommonTree_4', 0.16), ('CommonTree_5', 0.22), ('Birch_1', 0.11), ('Birch_2', 0.11), ('Birch_4', 0.12),
                 ('Pine_1', 0.18), ('Pine_2', 0.16), ('Pine_3', 0.14), ('Pine_4', 0.16), ('Pine_5', 0.38), ('TallThick_1', 0.12), ('TallThick_3', 0.12), ('GiantPine_1', 0.12), ('GiantPine_3', 0.12),
                 ('CherryBlossom_1', 0.08), ('CherryBlossom_2', 0.08), ('TwistedTree_1', 0.1), ('TwistedTree_2', 0.1), ('DeadTree_1', 0.07), ('DeadTree_2', 0.07), ('DeadTree_3', 0.07)]:
    items.append({'name': n + '_fern', 'src': f'{N}/{n}.gltf', 'decimate': ratio, 'trunk': 0.05, 'weld': True})
for n in ['Grass_Common_Short', 'Grass_Common_Tall', 'Grass_Wispy_Short', 'Grass_Wide_Short', 'Grass_Wide_Tall', 'Grass_Wispy_Tall']:
    items.append({'name': n + '_fern', 'src': f'{N}/{n}.gltf', 'decimate': 0.16})
usd('MedievalVillageMegaKit', '''StairsExteriorPlatform PropMetalFenceOrnament WallUnevenBrickWindowWideFlat WallUnevenBrickDoorFlat RoofRoundTiles6x10 BalconyCrossStraight BalconyCrossCorner PropBrick1 PropBrick3 RoofFrontSupports RoofLog'''.split())
usd('FantasyPropsMegaKit', '''BarrelHolder AnvilLog CageSmall BucketMetal Rope_2 Rope_3 ChainCoil Whetstone CrateMetal FarmCrateCarrot StallCartEmpty VaseRubbleMedium KeyMetal BedTwin2 SmallBottle Bottle_1 Pot1Lid Candle_2 BookGroupMedium_2 Workbench ShelfArch Chalice'''.split())
usd('UltimateModularRuins', '''BridgeSection ColumnBridgeSupport WallHole WallDoubleHole WindowOpen WindowBars WallArchRound WallArchRoundOvergrown Curve_1 Curve1Overgrown FloorDiamond FloorSquares Pot2 Pot3 Pot3Broken FlagWall2 Candles_1 Candles_2 BearTrapClosed
 Bush2x2 BushRound Stairs_2 RailStraight SupportTall DoorsRoundArch'''.split(), dec=0.45)
usd('MedievalVillageMegaKit', '''WallPlasterStraight WallPlasterStraightBase WallPlasterWoodGrid WallPlasterDoorRound WallPlasterDoorFlat WallPlasterWindowWideRound WallPlasterWindowThinRound WallPlasterWindowWideFlat
 WallUnevenBrickStraight WallUnevenBrickDoorRound WallUnevenBrickWindowThinRound WallUnevenBrickWindowWideRound WallArch
 CornerExteriorWideBrick CornerExteriorWood CornerExteriorBrick Door2Round Door4Flat Door1Round DoorFrameRoundBrick DoorFrameFlatWoodDark
 WindowWideRound1 WindowThinRound1 WindowWideFlat1 WindowShuttersWideRoundOpen WindowShuttersThinRoundOpen WindowShuttersThinRoundClosed WindowShuttersWideFlatOpen WindowShuttersWideRoundClosed
 FloorWoodDark FloorWoodLight FloorUnevenBrick FloorBrick RoofRoundTiles6x8 RoofRoundTiles6x6 RoofRoundTiles4x6 RoofFrontBrick6 RoofFrontBrick4 RoofTowerRoundTiles PropChimney PropChimney2
 StairsExteriorStraight StairInteriorSimple PropVine1 PropVine2 PropVine5 PropVine6 PropVine9 PropWagon PropCrate PropWoodenFenceSingle PropWoodenFenceExtension1 PropMetalFenceSimple PropSupport RoofWooden2x1 BalconySimpleStraight OverhangPlasterLong'''.split())
usd('FantasyPropsMegaKit', '''Barrel BarrelApples CrateWooden BucketWooden_1 LanternWall Bookcase_2 BedTwin1 TableLarge Chair_1 Stool Bench Cabinet CandleStick CandleStickTriple Candle_1 Mug Pot_1 Vase_2 Vase_4 Bag
 Potion_1 Potion_2 Potion_4 KeyGold Coin CoinPile CoinPile_2 Scroll_1 Scroll_2 Book_5 Book_7 BookStack_1 BookGroupMedium_1 Banner_1 Banner_2 Dummy Cauldron StallEmpty TorchMetal ShelfSimple NightstandShelf
 FarmCrateApple FarmCrateEmpty PouchLarge Rope_1 AxeBronze PickaxeBronze ShieldWooden SwordBronze WeaponStand Chandelier BookStand Anvil'''.split())
usd('UltimateModularRuins', '''ArchGothic ArchRound ColumnRound ColumnRoundShort ColumnSquare Wall WallBroken WallDoubleBroken WallHalf WallArchRoundBroken WallArchGothic WallOvergrown DoorsGothicArch DoorsGothicArchCovered
 FloorStandard FloorSquareLarge StatueStag StatueFox Torch Stairs Bricks Brick Skull Cart Pot1 Pot1Broken Pot2Broken FlagWall Trapdoor BearTrapOpen'''.split(), dec=0.38, keep=('FloorSquareLarge', 'Brick', 'Skull'))
# Texturen für die Quest 3: volle Auflösung der Pakete (bis 1024), Normal-Maps für Mauerwerk, Holz, Rinde und Fels
man = {'out': f'{OUT}/stage1.glb', 'maxtex': 1024, 'imgfmt': 'WEBP', 'items': items,
       'normals_for': ['Brick', 'Plaster', 'WoodTrim', 'RockTrim', 'RoundTiles', 'Bark', 'Rocks', 'PathRocks', 'Trim_Furniture', 'Trim_Props'],
       'texsize': {'Grass': 512, 'Flowers': 512, 'Mushrooms': 512, 'Vine': 512}}
json.dump(man, open(f'{OUT}/stage1.manifest.json', 'w'))
print(len(items), 'Modelle')
