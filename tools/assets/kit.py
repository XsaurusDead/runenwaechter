# Baut aus vielen Einzelmodellen (USD/glTF/GLB) ein kompaktes GLB-"Kit":
# ein benanntes Objekt pro Modell, gemeinsame Materialien, verkleinerte Texturen.
# Aufruf: python3 -I kit.py -- manifest.json
import bpy, sys, os, json, re

man = json.load(open(sys.argv[-1]))
OUT, MAXTEX = man['out'], man.get('maxtex', 1024)
KEEP_NORMALS = man.get('normals', False)
NORMALS_FOR = [k.lower() for k in man.get('normals_for', [])]   # Normal-Maps nur für Materialien mit diesen Namensteilen behalten
ANIMS = man.get('anims')  # None = alle behalten, Liste = nur diese (Teilstring)

bpy.ops.wm.read_factory_settings(use_empty=True)
report = {}

def import_file(path):
    before = set(bpy.data.objects)
    ext = path.lower().rsplit('.', 1)[-1]
    if ext in ('usda', 'usd', 'usdc'):
        bpy.ops.wm.usd_import(filepath=path)
    elif ext in ('gltf', 'glb'):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == 'fbx':
        bpy.ops.import_scene.fbx(filepath=path)
    return [o for o in bpy.data.objects if o not in before]

for item in man['items']:
    name, path = item['name'], item['src']
    if not os.path.exists(path):
        print('MISSING', path); continue
    new = import_file(path)
    meshes = [o for o in new if o.type == 'MESH']
    arms = [o for o in new if o.type == 'ARMATURE']
    if not meshes:
        print('NOMESH', path); continue
    if arms:
        # Figuren mit Skelett: Hierarchie behalten, nur benennen
        arms[0].name = name
        for i, m in enumerate(meshes): m.name = f'{name}_mesh{i}'
        for o in new:
            if o.type == 'EMPTY' and o.name.startswith('_materials'): bpy.data.objects.remove(o)
        report[name] = {'skinned': True}
        continue
    # Statische Modelle: Transformation anwenden, zu einem Objekt verbinden, an den Ursprung
    bpy.ops.object.select_all(action='DESELECT')
    for m in meshes:
        m.select_set(True)
        mw = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = mw
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1: bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = name; obj.data.name = name
    if item.get('decimate'):
        # Blätter stark, Stamm und Rest nur leicht vereinfachen (sonst zerfranst der Stamm)
        dec = item['decimate']
        bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active = obj
        if len(obj.material_slots) > 1:
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
        pieces = list(bpy.context.selected_objects)
        for pc in pieces:
            mname = pc.material_slots[0].material.name if pc.material_slots and pc.material_slots[0].material else ''
            leafy = any(k in mname for k in ('Leaves', 'Leaf', 'Flowers', 'Grass'))
            ratio = dec if (leafy or len(pieces) == 1) else item.get('trunk', 0.3)
            bpy.context.view_layer.objects.active = pc
            if item.get('weld') and not leafy:
                # Die Pakete liefern Stämme mit getrennten Eckpunkten je Fläche; erst verschmolzen lässt sich sauber vereinfachen
                import bmesh
                bm = bmesh.new(); bm.from_mesh(pc.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005); bm.to_mesh(pc.data); bm.free(); pc.data.update()
            mod = pc.modifiers.new('dec', 'DECIMATE'); mod.ratio = ratio; mod.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier='dec')
        bpy.ops.object.select_all(action='DESELECT')
        for pc in pieces: pc.select_set(True)
        bpy.context.view_layer.objects.active = pieces[0]
        if len(pieces) > 1: bpy.ops.object.join()
        obj = bpy.context.view_layer.objects.active
        obj.name = name; obj.data.name = name
    for o in new:
        try:
            if o != obj and o.name in bpy.data.objects and o.type != 'MESH': bpy.data.objects.remove(o)
        except ReferenceError: pass
    bb = [obj.matrix_world @ __import__('mathutils').Vector(c) for c in obj.bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    obj.data.calc_loop_triangles()
    # Blender: Z oben -> im GLB wird Y oben. Größe als [x(breit), y(hoch), z(tief)] melden
    report[name] = {'min': [round(mn[0], 3), round(mn[2], 3), round(-mx[1], 3)], 'max': [round(mx[0], 3), round(mx[2], 3), round(-mn[1], 3)], 'tris': len(obj.data.loop_triangles), 'mats': [s.material.name if s.material else None for s in obj.material_slots]}

# Materialien mit gleichem Basisnamen zusammenlegen (MI_Plaster.001 -> MI_Plaster)
base = {}
for m in list(bpy.data.materials):
    b = re.sub(r'\.\d{3}$', '', m.name)
    if b in base and base[b] != m: m.user_remap(base[b]);
    else: base[b] = m
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)

# Normal-Maps entfernen (Quest-Leistung), Texturen verkleinern
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree
    if not KEEP_NORMALS and not any(k in m.name.lower() for k in NORMALS_FOR):
        for n in list(nt.nodes):
            if n.type == 'NORMAL_MAP': nt.nodes.remove(n)
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf:
        for inp in ('Metallic',):
            if not bsdf.inputs[inp].is_linked: bsdf.inputs[inp].default_value = 0.0
        for l in list(bsdf.inputs['Roughness'].links): nt.links.remove(l)
        bsdf.inputs['Roughness'].default_value = 0.9
        # ungenutzte Bildknoten entfernen
        used = set()
        def walk(node):
            for i in node.inputs:
                for l in i.links:
                    used.add(l.from_node); walk(l.from_node)
        out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        if out: walk(out)
        for n in list(nt.nodes):
            if n.type == 'TEX_IMAGE' and n not in used: nt.nodes.remove(n)
TEXSIZE = man.get('texsize', {})
for img in list(bpy.data.images):
    if img.users == 0: bpy.data.images.remove(img); continue
    lim = MAXTEX
    for k, v in TEXSIZE.items():
        if k.lower() in img.name.lower(): lim = v
    if img.size[0] > lim or img.size[1] > lim:
        s = lim / max(img.size[0], img.size[1])
        img.scale(max(1, int(img.size[0] * s)), max(1, int(img.size[1] * s)))

# Animationen filtern
if ANIMS is not None:
    for a in list(bpy.data.actions):
        if not any(k.lower() in a.name.lower() for k in ANIMS): bpy.data.actions.remove(a)

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_image_format=man.get('imgfmt', 'AUTO'), export_jpeg_quality=85, export_apply=False, export_yup=True, export_texcoords=True, export_normals=True, export_tangents=False, export_materials='EXPORT', export_extras=False, export_cameras=False, export_lights=False, export_animation_mode='ACTIONS', export_force_sampling=True, export_optimize_animation_size=True)
json.dump(report, open(OUT.replace('.glb', '.json'), 'w'), indent=0)
print('DONE', OUT, os.path.getsize(OUT) // 1024, 'KB', len(report), 'models', len(bpy.data.materials), 'mats', len(bpy.data.images), 'imgs')
print('MATERIALS', [m.name for m in bpy.data.materials])
print('IMAGES', [(i.name, i.size[:]) for i in bpy.data.images])
