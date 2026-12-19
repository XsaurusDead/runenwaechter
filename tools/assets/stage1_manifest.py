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
def nat(names):
    for n in names:
        dec = None
        if isinstance(n, tuple): n, dec = n
        f = f'{N}/{n}.gltf'
        assert os.path.exists(f), f
        it = {'name': n, 'src': f}
        if dec: it['decimate'] = dec
        items.append(it)
nat([('CommonTree_1', 0.22), ('CommonTree_3', 0.36), ('CommonTree_5', 0.4), ('CommonTree_2', 0.22), ('Birch_1', 0.2), ('Birch_4', 0.22), ('Pine_1', 0.32), ('Pine_3', 0.25), ('Pine_5', 0.7), ('CherryBlossom_1', 0.14), ('TwistedTree_1', 0.18), ('DeadTree_1', 0.3), ('DeadTree_3', 0.3),
     ('Bush_Common', 0.6), ('Bush_Common_Flowers', 0.5), ('Bush_Large', 0.6), 'Bush_Long_1', 'Grass_Common_Short', 'Grass_Common_Tall', 'Grass_Wispy_Short', 'Grass_Wide_Short', ('Grass_Wheat', 0.5),
     ('Flower_1_Group', 0.5), 'Flower_2_Group', 'Flower_3_Group', ('Flower_4_Group', 0.5), ('Flower_7_Group', 0.6), 'Flower_3_Single', 'Flower_1_Single', 'Clover_1', 'Fern_1', 'Plant_1', 'Plant_7_Big', 'Plant_1_Big',
     ('Mushroom_Common', 0.5), ('Mushroom_RedCap', 0.5), 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', ('Rock_Big_1', 0.5), ('Rock_Big_2', 0.5),
     ('RockPath_Round_Small_1', 0.5), ('RockPath_Round_Small_2', 0.5), ('RockPath_Square_Small_1', 0.55), ('RockPath_Square_Small_2', 0.6), 'Pebble_Round_1', 'Pebble_Square_3'])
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
man = {'out': f'{OUT}/stage1.glb', 'maxtex': 1024, 'imgfmt': 'WEBP', 'items': items,
       'texsize': {'Bark': 512, 'Leaves': 512, 'Leaf': 512, 'Grass': 256, 'Flowers': 512, 'Mushrooms': 256, 'PathRocks': 256, 'Rocks': 512, 'Vine': 256, 'MetalOrnaments': 512, 'TrimCloth': 512, 'TrimMetal': 512, 'Brick': 512, 'RedBrick': 512, 'UnevenBrick': 512}}
json.dump(man, open(f'{OUT}/stage1.manifest.json', 'w'))
print(len(items), 'Modelle')
