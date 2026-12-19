# Baut die Skelett-Gegner der Kohlemine aus dem KayKit-Skelettpaket (CC0, Kay Lousberg):
# Waffe in die Hand, alle Teile zu einem Mesh, nur die benötigten Animationen, weniger Dreiecke, kleine Textur.
# Aufruf: python3 -I mine_creature.py -- <KayKit-Skeletons/addons/kaykit_character_pack_skeletons> <Ausgabeordner>
import bpy, sys, os, math
from mathutils import Matrix
import numpy as np

SRC, OUT = sys.argv[-2], sys.argv[-1]
os.makedirs(OUT, exist_ok=True)

# Name der Animation im Spiel -> Name im Paket
BASE = {'Idle': 'Idle', 'Walk': 'Walking_A', 'Run': 'Running_A', 'Hit': 'Hit_A', 'Death': 'Death_A'}
JOBS = [
    # Skelett-Kumpel: Nahkämpfer mit Axt
    dict(out='kumpel.glb', src='Skeleton_Minion.glb', right='Skeleton_Axe.gltf', ratio=0.5, tex=256, tint=(0.78, 0.86, 0.9),
         anims={**BASE, 'Attack': '1H_Melee_Attack_Chop', 'Awaken': 'Skeletons_Awaken_Floor'}),
    # Grubengeist: Skelett-Magier, schleudert Irrlichter
    dict(out='geist.glb', src='Skeleton_Mage.glb', right='Skeleton_Staff.gltf', ratio=0.5, tex=256, tint=(0.62, 0.95, 0.88),
         anims={**BASE, 'Attack': 'Spellcast_Shoot', 'Awaken': 'Skeletons_Awaken_Floor'}),
    # Der Grubenwächter (Boss): Skelett-Krieger mit Klinge und Schild
    dict(out='waechter.glb', src='Skeleton_Warrior.glb', right='Skeleton_Blade.gltf', left='Skeleton_Shield_Large_A.gltf', ratio=0.75, tex=512, tint=(0.55, 0.82, 0.9),
         anims={'Idle': 'Idle_Combat', 'Walk': 'Walking_B', 'Run': 'Running_B', 'Hit': 'Hit_B', 'Death': 'Death_A',
                'Chop': '2H_Melee_Attack_Chop', 'Spin': '2H_Melee_Attack_Spin', 'Summon': 'Spellcast_Summon', 'Raise': 'Spellcast_Raise', 'Leap': '1H_Melee_Attack_Jump_Chop', 'Taunt': 'Taunt'}),
]

def build(job):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f"{SRC}/Characters/gltf/{job['src']}")
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.parent is None: bpy.data.objects.remove(o)   # Hilfsform der Knochen
    skel_mat = bpy.data.materials.get('skeleton')
    # Waffen an die Hand-Knochen hängen (Lage wie ein glTF-Kind des Knochens)
    for side, bone in (('right', 'handslot.r'), ('left', 'handslot.l')):
        if not job.get(side): continue
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=f"{SRC}/Assets/gltf/{job[side]}")
        for ob in [o for o in bpy.data.objects if o not in before]:
            if ob.type != 'MESH': bpy.data.objects.remove(ob); continue
            ob.matrix_world = arm.matrix_world @ arm.pose.bones[bone].matrix @ Matrix.Rotation(-math.pi / 2, 4, 'X')
            ob.data.materials.clear(); ob.data.materials.append(skel_mat)
            vg = ob.vertex_groups.new(name=bone); vg.add(range(len(ob.data.vertices)), 1.0, 'REPLACE')
            mw = ob.matrix_world.copy(); ob.parent = arm; ob.matrix_world = mw
            ob.modifiers.new('Armature', 'ARMATURE').object = arm
    # Starre Teile an Knochen (Helm) ebenfalls zu gewichteten Teilen machen
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    for ob in meshes:
        if ob.parent_type == 'BONE':
            bone = ob.parent_bone; mw = ob.matrix_world.copy()
            ob.parent_type = 'OBJECT'; ob.matrix_world = mw
            vg = ob.vertex_groups.new(name=bone); vg.add(range(len(ob.data.vertices)), 1.0, 'REPLACE')
            if not any(m.type == 'ARMATURE' for m in ob.modifiers): ob.modifiers.new('Armature', 'ARMATURE').object = arm
    # Alles zu einem Mesh
    bpy.ops.object.select_all(action='DESELECT')
    body = next(o for o in meshes if o.name.endswith('_Body'))
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.name = job['out'][:-4]
    for m in [m for m in body.modifiers if m.type == 'ARMATURE'][1:]: body.modifiers.remove(m)
    body.data.calc_loop_triangles(); t0 = len(body.data.loop_triangles)
    mod = body.modifiers.new('dec', 'DECIMATE'); mod.ratio = job['ratio']
    while body.modifiers[0] != mod: bpy.ops.object.modifier_move_up(modifier='dec')
    bpy.ops.object.modifier_apply(modifier='dec')
    body.data.calc_loop_triangles(); t1 = len(body.data.loop_triangles)
    # Nur die benötigten Animationen behalten und umbenennen
    want = {v: k for k, v in job['anims'].items()}
    for a in list(bpy.data.actions):
        if a.name in want: a.name = want[a.name]
        else: bpy.data.actions.remove(a)
    # Textur verkleinern und einfärben (fahl-bläulich für die Mine)
    img = bpy.data.images.get('skeleton_texture')
    if img:
        img.scale(job['tex'], job['tex'])
        px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4); px[:, :3] *= np.array(job['tint'], dtype=np.float32); img.pixels = px.ravel().tolist(); img.pack()
    dst = f"{OUT}/{job['out']}"
    bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_yup=True, export_force_sampling=True,
                              export_optimize_animation_size=True, export_cameras=False, export_lights=False, export_image_format='WEBP')
    print('DONE', job['out'], t0, '->', t1, 'Dreiecke', os.path.getsize(dst) // 1024, 'KB', 'Animationen', sorted(a.name for a in bpy.data.actions))

for j in JOBS: build(j)
