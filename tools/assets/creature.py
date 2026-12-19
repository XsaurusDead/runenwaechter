# Vereinfacht ein animiertes Kreaturen-GLB (Dreiecke reduzieren, Animationen und Skelett bleiben erhalten).
# Aufruf: python3 -I creature.py -- eingabe.glb ausgabe.glb verhältnis
import bpy, sys, os
src, dst, ratio = sys.argv[-3], sys.argv[-2], float(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
tris0 = tris1 = 0
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    o.data.calc_loop_triangles(); tris0 += len(o.data.loop_triangles)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    mod = o.modifiers.new('dec', 'DECIMATE'); mod.ratio = ratio
    # Der Vereinfacher muss vor dem Skelett-Modifier wirken
    while o.modifiers[0] != mod: bpy.ops.object.modifier_move_up(modifier='dec')
    bpy.ops.object.modifier_apply(modifier='dec')
    o.data.calc_loop_triangles(); tris1 += len(o.data.loop_triangles)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_yup=True, export_force_sampling=True, export_optimize_animation_size=True, export_cameras=False, export_lights=False)
print('DONE', os.path.basename(dst), tris0, '->', tris1, 'Dreiecke', os.path.getsize(dst) // 1024, 'KB')
