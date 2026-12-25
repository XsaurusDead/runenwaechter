# Werkzeug für die Kampfarenen: baut Bausteine in Blender (Python-Modul bpy), backt Farbe, Relief und Glut in ein gemeinsames Bild je Arena
# und schreibt daraus ein GLB. Aufruf über a1.py … a5.py (siehe dort). BPY=<Ordner mit bpy>, ZIEL=<Ausgabeordner>, BILD=<Kantenlänge>, NUR=<Namen>.
# Maße in Metern. Blender: z nach oben, die Schauseite eines Bausteins zeigt nach -y (im Spiel +z, also zur Mitte der Arena).
import sys, os, math, random, time, json
sys.path.insert(0, os.environ.get('BPY', 'bl/lib'))
import bpy, bmesh
from mathutils import Vector as V, Matrix as M, noise, Euler
pi, tau = math.pi, math.tau
ZIEL = os.environ.get('ZIEL', 'bl/aus'); os.makedirs(ZIEL, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene; SC.render.engine = 'CYCLES'; SC.cycles.device = 'CPU'; SC.render.threads_mode = 'FIXED'; SC.render.threads = int(os.environ.get('KERNE', '4'))
SC.view_settings.view_transform = 'Standard'; SC.cycles.use_denoising = False

def hexf(h):   # Farbe wie im Bildprogramm (sRGB) -> linear
    if not isinstance(h, str): return (*h, 1.0) if len(h) == 3 else tuple(h)
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)
def T(x=0, y=0, z=0, rz=0, rx=0, ry=0, s=1): return M.Translation((x, y, z)) @ Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4() @ (M.Scale(s, 4) if not isinstance(s, tuple) else M.Diagonal((*s, 1)))

# ------------------------------------------------------------------ Stoffe
STOFFE = {}
class Netz:
    def __init__(s, m): s.t = m.node_tree; s.t.nodes.clear()
    def n(s, typ, ein=None, **eig):
        k = s.t.nodes.new(typ)
        for a, w in eig.items(): setattr(k, a, w)
        for a, w in (ein or {}).items(): s.an(k.inputs[a], w)
        return k
    def an(s, buchse, w):
        if hasattr(w, 'is_output'): s.t.links.new(w, buchse)
        elif hasattr(w, 'outputs'): s.t.links.new(w.outputs[0], buchse)
        elif w is not None: buchse.default_value = w
    def r(s, op, a, b=None, c=None, klemm=False): k = s.n('ShaderNodeMath', operation=op, use_clamp=klemm); [s.an(k.inputs[i], w) for i, w in enumerate((a, b, c)) if w is not None]; return k.outputs[0]
    def glatt(s, x, a, b): k = s.n('ShaderNodeMapRange', {'Value': x, 'From Min': a, 'From Max': b}, interpolation_type='SMOOTHSTEP'); return k.outputs[0]
    def misch(s, f, a, b, art='MIX'): k = s.n('ShaderNodeMix', data_type='RGBA', blend_type=art, clamp_factor=True); s.an(k.inputs[0], f); s.an(k.inputs[6], a); s.an(k.inputs[7], b); return k.outputs[2]
    def rampe(s, f, l): k = s.n('ShaderNodeValToRGB', {'Fac': f}); e = k.color_ramp; l = [(p, hexf(c)) for p, c in l]; e.elements[0].position, e.elements[0].color = l[0]; e.elements[1].position, e.elements[1].color = l[-1]; [setattr(e.elements.new(p), 'color', c) for p, c in l[1:-1]]; return k.outputs[0]
    def rausch(s, v, skala, detail=6, rau=0.6, verzerr=0.0): k = s.n('ShaderNodeTexNoise', {'Vector': v, 'Scale': skala, 'Detail': detail, 'Roughness': rau, 'Distortion': verzerr}); return k.outputs[0]
    def zellen(s, v, skala, art='F1', zufall=1.0): k = s.n('ShaderNodeTexVoronoi', {'Vector': v, 'Scale': skala, 'Randomness': zufall}, feature=art); return k.outputs['Distance'] if art != 'F1C' else k.outputs['Color']

BILDER = {}
def bild(name, feld):   # numpy-Feld (0..1, h×b oder h×b×3, Zeile 0 oben) als Blender-Bild
    import numpy as np
    if name in BILDER: return BILDER[name]
    f = np.asarray(feld, dtype=np.float32); f = f[..., None].repeat(3, 2) if f.ndim == 2 else f; h, b = f.shape[:2]
    im = bpy.data.images.new(name, b, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; a = np.ones((h, b, 4), np.float32); a[..., :3] = f[::-1]; im.pixels.foreach_set(a.ravel()); im.pack(); BILDER[name] = im; return im

def buntbild(name, feld):   # h×b×3 (sRGB 0..1, Zeile 0 oben) -> lineares Blender-Bild
    import numpy as np
    f = np.asarray(feld, np.float32); return bild(name, np.where(f <= 0.04045, f / 12.92, ((f + 0.055) / 1.055) ** 2.4))

# Ein Stoff aus Schichten: Grundfarbe (Farbverlauf über Rauschen) · je Stück eigener Ton · Adern · dunkle Fugen (Umgebungsschatten) · abgestoßene, helle
# Kanten · Moos/Schnee/Sand auf allem, was nach oben zeigt · Schmutz am Fuß · Gravur aus einem Bild (Bildlage "G") mit Glut oder Einlage
def stoff(name, rampe, skala=1.0, stueck=0.16, ton=0.0, fein=0.5, koerner=0.35, kante=('ffffff', 0.35), kantenweite=0.035, fuge=('000000', 0.75), fugenweite=0.7, belag=None, fuss=None, streck=(1, 1, 1),
          ader=None, relief=0.5, tiefe=0.05, glut=None, gravur=None, glanz=None, verlauf=None, saat=0.0, ziegel=None, gemaelde=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = Netz(m); STOFFE[name] = m
    ort = N.n('ShaderNodeTexCoord').outputs['Object']; zu = N.n('ShaderNodeAttribute', attribute_name='zu'); z1 = zu.outputs['Fac']; geo = N.n('ShaderNodeNewGeometry'); nz = N.n('ShaderNodeSeparateXYZ', {'Vector': geo.outputs['Normal']}).outputs; hz = N.n('ShaderNodeSeparateXYZ', {'Vector': ort}).outputs
    versatz = N.n('ShaderNodeCombineXYZ', {'X': N.r('MULTIPLY', z1, 37.0), 'Y': N.r('MULTIPLY', z1, 71.0), 'Z': N.r('MULTIPLY', z1, 19.0)}).outputs[0]   # jedes Stück bekommt seinen eigenen Ausschnitt
    lage = N.n('ShaderNodeVectorMath', operation='ADD'); N.an(lage.inputs[0], ort); N.an(lage.inputs[1], versatz); v = N.n('ShaderNodeMapping', {'Vector': lage.outputs[0], 'Scale': tuple(skala * q for q in streck)}).outputs[0]
    gross = N.rausch(v, 0.55, 3, 0.5); mittel = N.rausch(v, 2.4, 8, 0.62); klein = N.rausch(v, 11.0, 6, 0.65); chips = N.zellen(v, 3.6, 'SMOOTH_F1')
    f = N.r('ADD', N.r('MULTIPLY', gross, 0.45), N.r('MULTIPLY', mittel, 0.55)); f = N.r('ADD', f, N.r('MULTIPLY', N.r('SUBTRACT', z1, 0.5), stueck * 1.4)); f = N.r('ADD', f, N.r('MULTIPLY', N.r('SUBTRACT', klein, 0.5), koerner * 0.5))
    farbe = N.rampe(N.glatt(f, 0.28, 0.72), rampe); hoehe = N.r('ADD', N.r('MULTIPLY', mittel, 0.55), N.r('ADD', N.r('MULTIPLY', klein, 0.22 * fein), N.r('MULTIPLY', chips, 0.35)))
    if ton: farbe = N.n('ShaderNodeHueSaturation', {'Hue': N.r('ADD', 0.5, N.r('MULTIPLY', N.r('SUBTRACT', N.r('FRACT', N.r('MULTIPLY', z1, 7.31)), 0.5), ton)), 'Color': farbe}).outputs[0]
    if verlauf: farbe = N.misch(N.glatt(hz['Z'], verlauf[0], verlauf[1]), farbe, hexf(verlauf[2]))
    if ziegel:   # (Breite, Höhe, Fuge, Tonstreuung[, 'G']): Quadermauerwerk auf ebenen Wänden (x/z); mit 'G' nach der Bildlage G in Metern (gekrümmte Wände, Dächer)
        zq = N.n('ShaderNodeSeparateXYZ', {'Vector': N.n('ShaderNodeUVMap', uv_map='G').outputs[0]}).outputs if len(ziegel) > 4 else None; zx, zy = (zq['X'], zq['Y']) if zq else (hz['X'], hz['Z'])
        zv = N.n('ShaderNodeCombineXYZ', {'X': N.r('ADD', zx, N.r('MULTIPLY', N.r('SUBTRACT', klein, 0.5), 0.02)), 'Y': zy}).outputs[0]; zb = N.n('ShaderNodeTexBrick', {'Vector': zv, 'Color1': (0, 0, 0, 1), 'Color2': (1, 1, 1, 1), 'Mortar': (0.5, 0.5, 0.5, 1), 'Scale': 1.0, 'Mortar Size': ziegel[2], 'Mortar Smooth': 0.3, 'Bias': 0.0, 'Brick Width': ziegel[0], 'Row Height': ziegel[1]}); zf = zb.outputs['Fac']; zt = N.n('ShaderNodeSeparateColor', {'Color': zb.outputs['Color']}).outputs[0]
        farbe = N.misch(N.r('MULTIPLY', N.r('SUBTRACT', 1.0, zt), ziegel[3]), farbe, hexf(rampe[0][1])); farbe = N.misch(N.r('MULTIPLY', zf, 0.7), farbe, hexf(fuge[0])); hoehe = N.r('SUBTRACT', N.r('ADD', hoehe, N.r('MULTIPLY', zt, 0.15)), N.r('MULTIPLY', zf, 0.9))
    gl = None
    if gemaelde:   # dict(farbe=Bild, glut=Bild, deck): farbiges Bild auf der Bildlage G (Glasfenster, Mosaik, Wappen)
        guv = N.n('ShaderNodeUVMap', uv_map='G').outputs[0]; gi = N.n('ShaderNodeTexImage', {'Vector': guv}, image=gemaelde['farbe'], extension=gemaelde.get('rand', 'CLIP'), interpolation='Cubic'); farbe = N.misch(N.r('MULTIPLY', gi.outputs['Alpha'], gemaelde.get('deck', 1.0)), farbe, gi.outputs['Color'])
        if gemaelde.get('glut'): gl = N.n('ShaderNodeTexImage', {'Vector': guv}, image=gemaelde['glut'], extension=gemaelde.get('glutrand', 'CLIP'), interpolation='Cubic').outputs['Color']
        if gemaelde.get('hoehe'): hoehe = N.r('ADD', hoehe, N.r('MULTIPLY', N.n('ShaderNodeSeparateColor', {'Color': N.n('ShaderNodeTexImage', {'Vector': guv}, image=gemaelde['hoehe'], extension=gemaelde.get('rand', 'CLIP')).outputs['Color']}).outputs[0], gemaelde.get('tiefe', 1.0)))
    if ader:   # (Farbe, Breite, Menge, Skala, Glut?)
        q = N.rausch(v, ader[3], 5, 0.55, 0.9); a = N.r('ABSOLUTE', N.r('SUBTRACT', q, 0.5)); am = N.r('MULTIPLY', N.r('SUBTRACT', 1.0, N.glatt(a, 0.0, ader[1])), ader[2]); farbe = N.misch(am, farbe, hexf(ader[0])); hoehe = N.r('SUBTRACT', hoehe, N.r('MULTIPLY', am, 0.12))
        if len(ader) > 4 and ader[4]: g4 = N.misch(am, (0, 0, 0, 1), hexf(ader[4])); gl = g4 if gl is None else N.misch(1.0, gl, g4, 'ADD')
    gm = None
    if gravur:   # dict(bild, farbe, tiefe, glut): das Bild liegt auf der Bildlage "G"; außerhalb (negativ) wirkt es nicht
        uv = N.n('ShaderNodeUVMap', uv_map='G').outputs[0]; im = N.n('ShaderNodeTexImage', {'Vector': uv}, image=gravur['bild'], extension='CLIP', interpolation='Cubic'); gm = N.n('ShaderNodeSeparateColor', {'Color': im.outputs['Color']}).outputs[0]
        hoehe = N.r('SUBTRACT', hoehe, N.r('MULTIPLY', gm, gravur.get('tiefe', 0.8)))
        if gravur.get('farbe'): farbe = N.misch(N.r('MULTIPLY', gm, gravur.get('deck', 0.85)), farbe, hexf(gravur['farbe']))
    ao = N.n('ShaderNodeAmbientOcclusion', {'Distance': fugenweite}, samples=8, only_local=False).outputs['AO']; nah = N.n('ShaderNodeAmbientOcclusion', {'Distance': 0.09}, samples=8).outputs['AO']
    fase = N.n('ShaderNodeBevel', {'Radius': kantenweite}, samples=8); d = N.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); N.an(d.inputs[0], fase.outputs[0]); N.an(d.inputs[1], geo.outputs['True Normal']); krumm = N.r('SUBTRACT', 1.0, d.outputs['Value'])
    kant = N.r('MULTIPLY', N.glatt(krumm, 0.015, 0.16), N.glatt(nah, 0.55, 0.95)); kant = N.r('MULTIPLY', kant, N.glatt(N.r('ADD', mittel, N.r('MULTIPLY', klein, 0.5)), 0.5, 0.95))
    if belag:   # (dunkel, hell, Menge, Dicke): Moos, Schnee oder Sand
        w = N.r('ADD', N.r('MULTIPLY', nz['Z'], 0.62), N.r('ADD', N.r('MULTIPLY', N.rausch(ort, 1.7, 5, 0.65), 0.55), N.r('MULTIPLY', N.r('SUBTRACT', 1.0, ao), 0.25))); bm_ = N.glatt(w, 1.08 - belag[2], 1.2 - belag[2]); fl = N.rampe(N.glatt(N.rausch(ort, 26, 4, 0.7), 0.3, 0.7), [(0, belag[0]), (1, belag[1])])
        kant = N.r('MULTIPLY', kant, N.r('SUBTRACT', 1.0, bm_)); farbe_b = fl
    farbe = N.misch(N.r('MULTIPLY', kant, kante[1]), farbe, hexf(kante[0]))
    if belag: farbe = N.misch(bm_, farbe, farbe_b); hoehe = N.misch(bm_, hoehe, N.r('ADD', 0.75, N.r('MULTIPLY', N.rausch(ort, 34, 3, 0.7), belag[3])))
    if glanz:   # gemalter Glanz für Metall: hell, wo die Fläche schräg nach oben zeigt, dunkel nach unten
        bn = N.n('ShaderNodeSeparateXYZ', {'Vector': fase.outputs[0]}).outputs; q = N.r('ADD', N.r('MULTIPLY', bn['Z'], 0.5), 0.5); farbe = N.misch(N.r('MULTIPLY', N.glatt(q, 0.5, 0.95), glanz[1]), farbe, hexf(glanz[0])); farbe = N.misch(N.r('MULTIPLY', N.glatt(q, 0.45, 0.0), 0.55), farbe, hexf(glanz[2]))
    if fuss: farbe = N.misch(N.r('MULTIPLY', N.glatt(N.r('ADD', hz['Z'], N.r('MULTIPLY', N.r('SUBTRACT', mittel, 0.5), 0.9)), fuss[1], 0.0), fuss[2]), farbe, hexf(fuss[0]), 'MULTIPLY')
    dunkel = N.r('MULTIPLY', N.r('POWER', N.r('SUBTRACT', 1.0, ao), 1.15), fuge[1]); farbe = N.misch(dunkel, farbe, hexf(fuge[0])); farbe = N.misch(N.r('MULTIPLY', N.r('SUBTRACT', 1.0, nah), 0.55), farbe, hexf(fuge[0]))
    if gravur and gravur.get('glut'): g2 = N.misch(gm, (0, 0, 0, 1), hexf(gravur['glut'])); gl = g2 if gl is None else N.misch(1.0, gl, g2, 'ADD')
    if glut:   # (Farbe, Farbe2): selbstleuchtend mit Wolken darin
        g3 = N.rampe(N.glatt(N.r('ADD', N.r('MULTIPLY', mittel, 0.7), N.r('MULTIPLY', gross, 0.3)), 0.3, 0.7), [(0, glut[0]), (1, glut[1])]); gl = g3 if gl is None else N.misch(1.0, gl, g3, 'ADD')
    beule = N.n('ShaderNodeBump', {'Height': hoehe, 'Strength': relief, 'Distance': tiefe}); bsdf = N.n('ShaderNodeBsdfPrincipled', {'Base Color': farbe, 'Roughness': 0.75, 'Normal': beule}); aus = N.n('ShaderNodeOutputMaterial'); em = N.n('ShaderNodeEmission', {'Color': farbe}); eg = N.n('ShaderNodeEmission', {'Color': gl if gl is not None else (0, 0, 0, 1)})
    N.t.links.new(bsdf.outputs[0], aus.inputs[0]); m['wege'] = [bsdf.name, em.name, eg.name, aus.name]
    if gl is not None: N.an(bsdf.inputs['Emission Color'], gl); bsdf.inputs['Emission Strength'].default_value = 1.6
    return m
def weg(m, welcher): a = m['wege']; t = m.node_tree; t.links.new(t.nodes[a[welcher]].outputs[0], t.nodes[a[3]].inputs[0])

# ------------------------------------------------------------------ Formen
BAUTEN, SCHARF = [], {}   # SCHARF: Stoffname -> Faktor für die Bildschärfe (Schriftbänder, Bilder)
class Bau:
    """Ein Baustein: Stücke sammeln, am Ende ein Netz. Jedes Stück bekommt eine Zufallszahl („zu“) für seinen Farbton."""
    def __init__(s, name, saat=1, **mehr): s.name, s.r, s.P, s.F, s.m, s.z, s.G, s.glatt, s.mehr, s.lage = name, random.Random(saat), [], [], [], [], [], [], mehr, M.Identity(4); s.D, s.fein, s.B, s.bn, s.blatt = [], 1.0, [], 0, -1; s.stoffe = []; s.FI, s.fz, s.gl = [], 0, {}; BAUTEN.append(s)
    def gleich(s, art, n=8):
        """with a.gleich('fenster', 6): alles darin gilt als ein Teil. Von jeder Art bekommen nur n Teile ein eigenes Bildstück, die übrigen benutzen es mit (Teile einer Art müssen gleich gebaut sein)"""
        from contextlib import contextmanager
        @contextmanager
        def zone():
            alt = s.blatt, s.fz; s.bn += 1; s.blatt = s.bn; s.gl[s.bn] = (str(art), n); s.fz = 0
            try: yield s
            finally: s.blatt, s.fz = alt
        return zone()
    def stoffnr(s, n):
        if n not in s.stoffe: s.stoffe.append(n)
        return s.stoffe.index(n)
    def nimm(s, bm, mat, lage=None, zu=None, glatt=True):
        L = s.lage @ (lage if lage is not None else M.Identity(4)); o = len(s.P); z = s.r.random() if zu is None else zu; k = s.stoffnr(mat); bm.verts.index_update(); uv = bm.loops.layers.uv.get('G'); um = L.determinant() < 0
        s.P += [L @ v.co for v in bm.verts]
        for f in bm.faces:
            l = list(f.loops); l = l[::-1] if um else l; s.F.append([o + q.vert.index for q in l]); s.G.append([tuple(q[uv].uv) for q in l] if uv else [(-1, -1)] * len(l)); s.m.append(k); s.z.append(z); s.glatt.append(glatt); s.D.append(s.fein * SCHARF.get(mat, 1.0)); s.B.append(s.blatt); s.FI.append(s.fz); s.fz += 1
        bm.free(); return s
    # --- Grundformen
    def graviere(s, b, g):
        """Bildlage G flach auf die Vorder- (und Rück-)seite legen: g = dict(b, h, z, uv, hinten): Breite, Höhe, Unterkante des Bildes"""
        l = b.loops.layers.uv.new('G'); u0, v0, u1, v1 = g.get('uv', (0, 0, 1, 1)); b.normal_update()
        for f in b.faces:
            vorn = f.normal.y < -0.6; hinten = f.normal.y > 0.6 and g.get('hinten')
            for q in f.loops: c = q.vert.co; q[l].uv = (u0 + (u1 - u0) * ((c.x if vorn else -c.x) / g['b'] + 0.5), v0 + (v1 - v0) * (c.z - g['z']) / g['h']) if vorn or hinten else (-1, -1)
    def quader(s, gr, mat, lage=None, fase=0.05, rau=0.0, teil=0, seg=1, keil=None, zu=None, f=1.3, grav=None):
        """gr = (x, y, z) Größe, Ursprung unten Mitte. keil = (oben x, oben y) verjüngt nach oben; rau = Unregelmäßigkeit in Metern; teil = Unterteilung für raue Steine"""
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1.0)
        for v in b.verts: v.co = V((v.co.x * gr[0] * (keil[0] if keil and v.co.z > 0 else 1), v.co.y * gr[1] * (keil[1] if keil and v.co.z > 0 else 1), (v.co.z + 0.5) * gr[2]))
        if rau and not teil:
            for v in b.verts: v.co += V([(s.r.random() - 0.5) * 2 * rau for _ in range(3)])
        if fase: bmesh.ops.bevel(b, geom=list(b.edges), offset=min(fase, min(gr) * 0.4), segments=seg, affect='EDGES', profile=0.6)
        if teil: bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if e.calc_length() > min(gr) * 0.45], cuts=teil, use_grid_fill=True); s.knautsch(b, rau, f)
        if grav: s.graviere(b, grav)
        return s.nimm(b, mat, lage, zu)
    def knautsch(s, b, rau, f=1.3, nurz=False):
        o = V([s.r.random() * 90 for _ in range(3)])
        for v in b.verts:
            d = noise.noise_vector(v.co * f + o) * rau + noise.noise_vector(v.co * f * 2.7 + o) * rau * 0.4; v.co += V((0, 0, d.z)) if nurz else d
    def platte(s, umriss, z0, z1, mat, lage=None, fase=0.03, rau=0.0, zu=None, seg=1, unten=False):
        """Vieleck (gegen den Uhrzeigersinn) als Platte mit gefaster Oberkante"""
        b = bmesh.new(); u = [b.verts.new((x, y, z0)) for x, y in umriss]; o = [b.verts.new((x, y, z1 + (s.r.random() - 0.5) * rau)) for x, y in umriss]; n = len(u); oben = b.faces.new(o)
        for i in range(n): b.faces.new((u[i], u[(i + 1) % n], o[(i + 1) % n], o[i]))
        if unten: b.faces.new(u[::-1])
        if fase: bmesh.ops.bevel(b, geom=[e for e in oben.edges], offset=fase, segments=seg, affect='EDGES', profile=0.6)
        return s.nimm(b, mat, lage, zu)
    def dreh(s, profil, mat, n=16, lage=None, zu=None, kante=None, rau=0.0, bogen=None, streck=1.0, innen=False):
        """Drehkörper: profil = [(Radius, Höhe), …] von unten nach oben; kante(winkelnummer) -> Faktor für Riefen; bogen = (a0, a1) nur ein Stück"""
        fluss = sum((r0 + r1) ** 2 * (z1 - z0) for (r0, z0), (r1, z1) in zip(profil, profil[1:]))
        if fluss < -1e-6 and not innen: profil = profil[::-1]   # von oben nach unten angegeben: sonst schauten die Flächen nach innen
        b = bmesh.new(); a0, a1 = bogen or (0, tau); m = n + 1 if bogen else n; R = []
        for r, z in profil:
            if r < 1e-4: R.append([b.verts.new((0, 0, z))]); continue
            R.append([b.verts.new((r * (kante(i) if kante else 1) * math.cos(a0 + (a1 - a0) * i / n), r * (kante(i) if kante else 1) * math.sin(a0 + (a1 - a0) * i / n) * streck, z)) for i in range(m)])
        for A, B in zip(R, R[1:]):
            for i in range(n):
                j = (i + 1) % m; q = [A[i % len(A)], A[j % len(A)], B[j % len(B)], B[i % len(B)]]; w = []; [w.append(x) for x in q if x not in w]
                if len(w) > 2: b.faces.new(w[::-1] if innen else w)
        if rau: s.knautsch(b, rau)
        return s.nimm(b, mat, lage, zu)
    def rohr(s, punkte, radien, mat, n=8, lage=None, zu=None, rau=0.0, f=1.3, spitz=True, riefen=0.0, dreh=0.0, flach=1.0):
        """Schlauch entlang einer Kurve (Catmull-Rom schon aufgelöst): Wurzeln, Äste, Hörner, Ketten"""
        if hasattr(radien, '__len__') and len(radien) != len(punkte): radien = lauf(list(radien), len(punkte))   # wenige Stützwerte über die ganze Länge verteilen
        b = bmesh.new(); P = [V(p) for p in punkte]; k = len(P); R = []; t0 = (P[1] - P[0]).normalized(); nn = t0.orthogonal().normalized() if abs(t0.z) > 0.95 else V((0, 0, 1)).cross(t0).normalized()
        for i, p in enumerate(P):
            t = (P[min(i + 1, k - 1)] - P[max(i - 1, 0)]).normalized(); nn = (nn - t * nn.dot(t)).normalized(); bn = t.cross(nn); r = radien[i] if hasattr(radien, '__len__') else radien
            R.append([b.verts.new(p + (nn * math.cos(a) + bn * math.sin(a) * flach) * r * (1 + riefen * math.cos(a * 3 + i * 0.5 * dreh))) for a in (tau * j / n + dreh * i for j in range(n))])
        for A, B in zip(R, R[1:]):
            for j in range(n): b.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
        for r, p, um in ((R[0], P[0], True), (R[-1], P[-1], False)):
            if spitz: c = b.verts.new(p + ((P[0] - P[1]) if um else (P[-1] - P[-2])).normalized() * (radien[0 if um else -1] if hasattr(radien, '__len__') else radien) * 0.5); [b.faces.new((r[(j + 1) % n], r[j], c) if um else (r[j], r[(j + 1) % n], c)) for j in range(n)]
            else: b.faces.new(r[::-1] if um else r)
        if rau: s.knautsch(b, rau, f)
        return s.nimm(b, mat, lage, zu)
    def fels(s, gr, mat, lage=None, fein=2, rau=0.28, schnitte=7, zu=None):
        """Felsbrocken: Kugel, verbeult und mit ebenen Schnitten"""
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=fein, radius=0.5); o = V([s.r.random() * 90 for _ in range(3)]); E = []
        for _ in range(schnitte): n = V((s.r.gauss(0, 1), s.r.gauss(0, 1), s.r.gauss(0, 0.8))).normalized(); E.append((n, 0.30 + s.r.random() * 0.13))
        for v in b.verts:
            v.co *= 1 + noise.noise(v.co * 2.2 + o) * rau
            for n, d in E: q = v.co.dot(n); v.co -= n * max(0, q - d)
            v.co = V((v.co.x * gr[0], v.co.y * gr[1], (v.co.z + 0.42) * gr[2]))
        return s.nimm(b, mat, lage, zu)
    def kristall(s, r, h, mat, lage=None, n=6, spitze=0.28, zu=None, fuss=0.82, rau=0.05):
        b = bmesh.new(); A, B = [], []; c = b.verts.new((s.r.uniform(-1, 1) * r * 0.25, s.r.uniform(-1, 1) * r * 0.25, h))
        for i in range(n): a = tau * i / n + s.r.uniform(-1, 1) * 0.16; q = r * (1 + s.r.uniform(-1, 1) * 0.14); A.append(b.verts.new((q * fuss * math.cos(a), q * fuss * math.sin(a), 0))); B.append(b.verts.new((q * math.cos(a), q * math.sin(a), h * (1 - spitze) + s.r.uniform(-1, 1) * h * rau)))
        for i in range(n): j = (i + 1) % n; b.faces.new((A[i], A[j], B[j], B[i])); b.faces.new((B[i], B[j], c))
        return s.nimm(b, mat, lage, zu, glatt=False)
    def tafel(s, br, h, mat, lage=None, uv=(0, 0, 1, 1), zu=0.5, teil=1, waben=None):
        """Ebene Tafel mit Bildlage G (für Gravuren): steht in x/z, schaut nach -y, Ursprung unten Mitte"""
        b = bmesh.new(); l = b.loops.layers.uv.new('G'); X = [[b.verts.new((-br / 2 + br * i / teil, 0, h * j / teil)) for i in range(teil + 1)] for j in range(teil + 1)]
        for j in range(teil):
            for i in range(teil):
                f = b.faces.new((X[j][i], X[j][i + 1], X[j + 1][i + 1], X[j + 1][i]))
                for q in f.loops: q[l].uv = (uv[0] + (uv[2] - uv[0]) * (q.vert.co.x / br + 0.5), uv[1] + (uv[3] - uv[1]) * q.vert.co.z / h)
        return s.nimm(b, mat, lage, zu)
    def ring(s, r0, r1, mat, n=32, lage=None, uv=None, z=0.0, zu=0.5, bogen=None):
        """flacher Kreisring, schaut nach oben; Bildlage G über das Quadrat ±uv"""
        b = bmesh.new(); l = b.loops.layers.uv.new('G'); a0, a1 = bogen or (0, tau); m = n + 1 if bogen else n; A = [b.verts.new((r0 * math.cos(a0 + (a1 - a0) * i / n), r0 * math.sin(a0 + (a1 - a0) * i / n), z)) for i in range(m)] if r0 > 0 else [b.verts.new((0, 0, z))]; B = [b.verts.new((r1 * math.cos(a0 + (a1 - a0) * i / n), r1 * math.sin(a0 + (a1 - a0) * i / n), z)) for i in range(m)]
        for i in range(n):
            j = (i + 1) % m; f = b.faces.new((A[i], B[i], B[j], A[j]) if r0 > 0 else (A[0], B[i], B[j]))
            for q in f.loops: q[l].uv = (q.vert.co.x / (2 * uv) + 0.5, q.vert.co.y / (2 * uv) + 0.5) if uv else (-1, -1)
        return s.nimm(b, mat, lage, zu)
    def leiste(s, weg, profil, mat, zu_=False, lage=None, zu=None, glatt=True, deckel=True):
        """Profil entlang eines Wegs in der x/z-Ebene ziehen: weg = [(x, z), …], profil = geschlossenes Vieleck [(außen, y), …]; außen = links vom Weg (Bogen von links nach rechts: nach oben/außen)"""
        b = bmesh.new(); W = [V((x, 0, z)) for x, z in weg]; k = len(W); R = []
        for i, p in enumerate(W):
            a = (p - W[i - 1]) if i or zu_ else (W[1] - p); c = (W[(i + 1) % k] - p) if i < k - 1 or zu_ else (p - W[i - 1]); a.normalize(); c.normalize(); na, nc = V((-a.z, 0, a.x)), V((-c.z, 0, c.x)); n = (na + nc); n = n.normalized() if n.length > 1e-6 else na; n = n / max(0.35, n.dot(na)); R.append([b.verts.new(p + n * u + V((0, y, 0))) for u, y in profil])
        m = len(profil)
        for A, B in list(zip(R, R[1:])) + ([(R[-1], R[0])] if zu_ else []):
            for j in range(m): b.faces.new((A[j], A[(j + 1) % m], B[(j + 1) % m], B[j]))
        if deckel and not zu_: b.faces.new(R[0][::-1]); b.faces.new(R[-1])
        bmesh.ops.recalc_face_normals(b, faces=b.faces); return s.nimm(b, mat, lage, zu, glatt)
    def wandloch(s, bogen, links, rechts, unten, oben, y, mat, lage=None, zu=0.5, raster=0.0):
        """Wandfläche (schaut nach -y) mit Bogenöffnung: bogen = [(x, z), …] von links unten über den Scheitel nach rechts unten; oben darf eine Funktion von x sein"""
        f = oben if callable(oben) else (lambda x: oben); b = bmesh.new(); q = lambda x, z: b.verts.new((x, y, z)); xs = [p[0] for p in bogen]; w0, w1, zu0 = min(xs), max(xs), bogen[0][1]
        def flaeche(P): b.faces.new([q(*p) for p in P])
        O = [p for i, p in enumerate(bogen) if i == 0 or abs(p[0] - bogen[i - 1][0]) > 1e-6]; zl = max([p[1] for p in bogen if abs(p[0] - w0) < 1e-6]); 
        for a, c in zip(bogen, bogen[1:]):
            if abs(a[0] - c[0]) > 1e-6: flaeche([a, c, (c[0], f(c[0])), (a[0], f(a[0]))])
        for x0, x1 in ((links, w0), (w1, rechts)): t = (x0 + x1) / 2; flaeche([(x0, unten), (x1, unten), (x1, f(x1)), (t, f(t)), (x0, f(x0))])
        if zu0 > unten + 1e-6: flaeche([(w0, unten), (w1, unten), (w1, zu0), (w0, zu0)])
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.triangulate(b, faces=[g for g in b.faces if len(g.verts) > 4]); return s.nimm(b, mat, lage, zu)
    def scheibe(s, umriss, y, mat, lage=None, uv=None, zu=0.5, flip=False):
        """ebenes Vieleck in x/z (schaut nach -y) mit Bildlage G über sein Umrechteck (oder uv = (x0, z0, x1, z1))"""
        b = bmesh.new(); l = b.loops.layers.uv.new('G'); X = [p[0] for p in umriss]; Z_ = [p[1] for p in umriss]; x0, z0, x1, z1 = uv or (min(X), min(Z_), max(X), max(Z_)); f = b.faces.new([b.verts.new((x, y, z)) for x, z in umriss]); f.normal_update()
        if f.normal.y > 0: f.normal_flip()
        for q in f.loops: q[l].uv = ((q.vert.co.x - x0) / (x1 - x0), (q.vert.co.z - z0) / (z1 - z0))
        bmesh.ops.triangulate(b, faces=list(b.faces)); return s.nimm(b, mat, lage, zu)
    def zapfen(s, a, e, n, mat, lang=(0.2, 0.9), dick=0.07, lage=None, seiten=5):
        """Eiszapfen an einer Kante von a nach e"""
        a, e = V(a), V(e)
        for i in range(n):
            t = (i + s.r.uniform(0.1, 0.9)) / n; l = s.r.uniform(*lang) * (0.55 + 0.45 * s.r.random()); r = dick * (0.6 + 0.8 * l / lang[1]); p = a.lerp(e, t); b = bmesh.new(); o = [b.verts.new((r * math.cos(tau * j / seiten), r * math.sin(tau * j / seiten), 0.03)) for j in range(seiten)]; m = [b.verts.new((r * 0.55 * math.cos(tau * j / seiten + 0.3), r * 0.55 * math.sin(tau * j / seiten + 0.3), -l * 0.45)) for j in range(seiten)]; c = b.verts.new((s.r.gauss(0, 0.01), s.r.gauss(0, 0.01), -l))
            for j in range(seiten): k = (j + 1) % seiten; b.faces.new((m[j], m[k], o[k], o[j])); b.faces.new((c, m[k], m[j]))
            s.nimm(b, mat, (lage or M.Identity(4)) @ M.Translation(p))
        return s
    def haube(s, gr, mat, lage=None, wulst=0.5, rau=0.05):
        """Schneehaube: gewölbtes Kissen (x, y, Höhe) auf einer Fläche"""
        b = bmesh.new(); nx, ny = max(3, int(gr[0] / 0.35)), max(3, int(gr[1] / 0.3)); G = [[None] * (nx + 1) for _ in range(ny + 1)]; o = s.r.random() * 50
        for j in range(ny + 1):
            for i in range(nx + 1): u, v = i / nx * 2 - 1, j / ny * 2 - 1; h = (1 - abs(u) ** 6) ** 0.5 * (1 - abs(v) ** 4) ** 0.5; x, y = u * gr[0] / 2, v * gr[1] / 2; G[j][i] = b.verts.new((x, y, gr[2] * h * (0.75 + 0.5 * noise.noise(V((x * 1.4 + o, y * 1.4, 0)))) - 0.03 + s.r.uniform(-1, 1) * rau * 0.2 * h))
        for j in range(ny):
            for i in range(nx): b.faces.new((G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]))
        return s.nimm(b, mat, lage)
    def laub(s, punkte, gr, mat, n=1, streu=0.25, nachunten=0.35):
        """Blätter: gefaltete Rauten an den Punkten (mit Normale)"""
        for p, nrm in punkte:
            for _ in range(n):
                s.bn += 1; s.blatt = s.bn; b = bmesh.new(); g = gr * s.r.uniform(0.7, 1.3); q = [b.verts.new((x * g, y * g, z * g)) for x, y, z in ((0, 0, 0.08), (0.5, 0.14, 0.05), (0.34, 0.09, 0.55), (0, 0, 1), (-0.34, 0.09, 0.55), (-0.5, 0.14, 0.05))]; b.faces.new((q[0], q[1], q[2], q[3])); b.faces.new((q[0], q[3], q[4], q[5]))
                nn = (V(nrm) + V([s.r.gauss(0, 0.35) for _ in range(3)])).normalized(); L = (-nn).to_track_quat('Y', 'Z').to_matrix().to_4x4(); s.nimm(b, mat, M.Translation(V(p) + V([s.r.gauss(0, streu) for _ in range(3)])) @ L @ M.Rotation(pi + s.r.gauss(0, 0.7), 4, 'Y'))
        s.blatt = -1; return s
    def ranke(s, start, gr, mat, laenge=4.0, richt=(0, -1, 0), auf=1.0, dicht=11, breit=0.16, kurven=0.5, zweige=2, abstand=0.03):
        """Efeuranke: wächst von start auf der Oberfläche der schon gesetzten Stücke entlang; Blätter liegen auf dem Stein"""
        from mathutils.bvhtree import BVHTree
        if getattr(s, '_bn', 0) != len(s.F): s._b = BVHTree.FromPolygons(s.P, s.F); s._bn = len(s.F)
        r = V(richt).normalized(); quer = V((0, 0, 1)).cross(r).normalized(); hoch = V((0, 0, 1)); P = []
        def lauf_(p, w, l):
            t = 0
            while t < l:
                w += s.r.gauss(0, kurven) * 0.22; p = p + (quer * math.sin(w) + hoch * math.cos(w) * auf) * 0.09; t += 0.09; h = s._b.ray_cast(p + r * 3, -r, 4.2)
                if h[0] is None: w += 0.5 * (1 if s.r.random() < 0.5 else -1); continue
                for _ in range(max(1, round(dicht * 0.09 * (1.3 - 0.6 * t / l)))):
                    q = p + quer * s.r.gauss(0, breit) + hoch * s.r.gauss(0, breit * 0.8); g = s._b.ray_cast(q + r * 3, -r, 4.2)
                    if g[0] is not None and (g[0] - h[0]).length < 0.6: P.append((g[0] + g[1] * abstand, g[1] * 0.8 + V((0, 0, 0.25)) + r * 0.3))
        lauf_(V(start), s.r.gauss(0, 0.3), laenge)
        for k in range(zweige): lauf_(V(start) + hoch * auf * laenge * s.r.uniform(0.15, 0.6), (1 if k % 2 else -1) * s.r.uniform(0.6, 1.2), laenge * s.r.uniform(0.25, 0.5))
        n = s._bn; s.laub(P, gr, mat, 1, 0.012); s._bn = n if False else len(s.F); return s
    def farn(s, p, gr, mat, n=9):
        """Farnbüschel: überhängende Wedel"""
        for i in range(n):
            s.bn += 1; s.blatt = s.bn; w = tau * i / n + s.r.uniform(-0.3, 0.3); l = gr * s.r.uniform(0.75, 1.2); b = bmesh.new(); c, d = math.cos(w), math.sin(w); L = []
            for t, br in ((0, 0.05), (0.3, 0.16), (0.65, 0.13), (1.0, 0.0)): x = l * (0.15 + t * 0.85) * t ** 0.3 if t else 0.0; z = l * (0.95 * t - 0.85 * t * t); m = V((c * x, d * x, z)); q = V((-d, c, 0)) * br * l; L.append([b.verts.new(m - q), b.verts.new(m + V((0, 0, -0.05 * l * (br > 0.1)))), b.verts.new(m + q)] if br else [b.verts.new(m)])
            for A, B in zip(L, L[1:]):
                if len(B) == 1: b.faces.new((A[0], A[1], B[0])); b.faces.new((A[1], A[2], B[0]))
                else: b.faces.new((A[0], A[1], B[1], B[0])); b.faces.new((A[1], A[2], B[2], B[1]))
            s.nimm(b, mat, M.Translation(V(p)))
        s.blatt = -1; return s
    def augen(s):
        """Augenpunkte im Raum des Bausteins: Wandstücke (rueck/vorn) sieht man nur von -y, haengt = Höhe der Aufhängung über dem Boden"""
        r = random.Random(3); h = s.mehr.get('haengt', 0.0); vorn = 'rueck' in s.mehr or s.mehr.get('vorn'); weit_ = 0 if vorn else 0.6 * max(max(abs(p.x), abs(p.y)) for p in s.P); A = []
        for d in (1.2, 2.5, 5.0, 9.0, 17.0, 32.0) + ((60.0, 110.0) if s.mehr.get('fern') else ()):
            for i in range(9 if vorn else 12): w = -pi / 2 + (i - 4) / 4 * 1.25 + r.uniform(-0.12, 0.12) if vorn else tau * (i + r.random()) / 12; A.append(V((math.cos(w) * (d + weit_), math.sin(w) * (d + weit_) - (0.4 if vorn else 0), r.uniform(0.9, 2.3) - h + (r.uniform(0, 0.16) * d if d > 40 else 0))))
        return A
    def gesehen(s, T_, A, p, n, m, seite, genug, dicht=False):
        """wie viele Augen sehen die Fläche von vorn (seite=1) oder von hinten (-1)?"""
        z = 0; Q = [m] + [m.lerp(x, 0.62) for x in p]; n = n * seite
        if dicht: Q += [m.lerp(x, k) for x in p + [a.lerp(b, u) for a, b in zip(p, p[1:] + p[:1]) for u in (0.25, 0.5, 0.75)] for k in (0.3, 0.8, 0.93, 0.985)]
        for a in A:
            if (a - m).dot(n) <= 0.02 * (a - m).length: continue
            for q in Q:
                o = q + n * getattr(s, 'hub_', 0.004); d = a - o; h = T_.ray_cast(o, d.normalized(), d.length)
                if h[0] is None: z += 1; break
            if z >= genug: break
        return z
    def verdeckt_weg(s, weit=0.22, strahlen=16):
        """Flächen entfernen, die niemand sehen kann: nach unten auf dem Boden oder in jede Richtung sofort verdeckt"""
        from mathutils.bvhtree import BVHTree
        LAUB = ('efeu', 'farn', 'blatt'); BL = s.mehr.get('blenden', ()); np_ = len(s.P); weit = s.mehr.get('weit', weit)   # blenden: Flächen, die im fertigen Bau das Nachbarstück schließt (nur für die Sichtprüfung)
        T_ = BVHTree.FromPolygons(list(s.P) + [V(p) for q in BL for p in q], [f for f, m in zip(s.F, s.m) if s.stoffe[m] not in LAUB] + [[np_ + sum(len(x) for x in BL[:i]) + j for j in range(len(q))] for i, q in enumerate(BL)]); B = []; A = s.augen(); F0 = [list(f) for f in s.F]; s.dop, s.dreh_, s.rett = [], 0, 0; r = random.Random(1); RI = [V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized() for _ in range(strahlen)]
        for i, f in enumerate(s.F):
            p = [s.P[j] for j in f]; m = sum(p, V()) / len(p); n = sum(((p[k] - p[0]).cross(p[k + 1] - p[0]) for k in range(1, len(p) - 1)), V())   # über alle Ecken, sonst kippt die Richtung bei eingebuchteten Umrissen
            if n.length < 1e-12: B.append(True); s.dop.append(0); continue
            n.normalize(); st = s.stoffe[s.m[i]]; s.hub_ = 0.004 + (min(0.05, 1.05 * max(abs((x - m).dot(n)) for x in p)) if len(p) > 3 else 0)   # verwundene Vierecke verdecken sich sonst selbst
            if s.B[i] in s.gl:   # gleiche Teile: nie umdrehen, nur Verdecktes weglassen
                v = s.gesehen(T_, A, p, n, m, 1, 1) or (max((x - m).length for x in p) > 0.2 and s.gesehen(T_, A, p, n, m, 1, 1, True)); w = s.gesehen(T_, A, p, n, m, -1, 1) if not v else 0; B.append(bool(v or w)); s.dop.append(int(bool(w))); continue
            if st in LAUB:   # Blätter: die Seite nach außen drehen, die man öfter sieht; was man von beiden sieht, wird doppelt
                v, w = s.gesehen(T_, A, p, n, m, 1, 99), s.gesehen(T_, A, p, n, m, -1, 99); B.append(True); s.dop.append(int(min(v, w) > (3 if st == 'farn' else 0.3 * max(v, w))))
                if w > v: s.F[i] = list(f)[::-1]; s.G[i] = list(s.G[i])[::-1]; s.dreh_ += 1
                continue
            gr = max((x - m).length for x in p) > 0.2; v = s.gesehen(T_, A, p, n, m, 1, 1) or (gr and s.gesehen(T_, A, p, n, m, 1, 1, True))   # große Flächen, in der Mitte zugestellt: vielleicht schaut nur ein Rand heraus
            w = s.gesehen(T_, A, p, n, m, -1, 2) >= 2 or (gr and s.gesehen(T_, A, p, n, m, -1, 2, True) >= 2)
            if w and not v: s.F[i] = list(f)[::-1]; s.G[i] = list(s.G[i])[::-1]; s.dreh_ += 1; B.append(True); s.dop.append(0); continue   # zeigt nach innen
            s.dop.append(int(w))   # beide Seiten zu sehen (Tuch, offene Schale): Rückseite kommt nach dem Backen dazu
            if v or w: B.append(True); s.rett += n.z < -0.85 and max(q.z for q in p) < 0.06; continue
            if n.z < -0.85 and max(q.z for q in p) < 0.06: B.append(False); continue
            frei = False
            k = max(2, min(7, math.ceil(max((x - m).length for x in p) / 0.16))); ST = [m] + [m.lerp(x, t / k * 0.985) for x in p for t in range(1, k + 1)] + [m.lerp((x + y) / 2, t / k * 0.985) for x, y in zip(p, p[1:] + p[:1]) for t in range(1, k + 1)]
            for q in ST:
                for d in RI:
                    d = d if d.dot(n) > 0 else -d; h = T_.ray_cast(q + n * s.hub_, (d + n * 0.3).normalized(), weit)
                    if h[0] is None: frei = True; break
                if frei: break
            B.append(frei)
        # Beidseitig sichtbare Flächen richten sich nach ihren Nachbarn: Wurde das übrige Stück umgedreht, gilt das auch für sie. Sonst bekäme die Schauseite das Bild der dunklen Innenseite
        K_ = {}; [K_.setdefault((f[k], f[(k + 1) % len(f)]), i) for i, f in enumerate(F0) for k in range(len(f))]; T1 = list(range(len(F0)))
        def oben(i):
            while T1[i] != i: T1[i] = T1[T1[i]]; i = T1[i]
            return i
        for (x, y), i in K_.items():   # Nachbarn mit gleichem Umlaufsinn: die Kante läuft in beiden Flächen gegenläufig
            j = K_.get((y, x))
            if j is not None and s.m[i] == s.m[j]: T1[oben(i)] = oben(j)
        Z_ = {}
        for i in range(len(F0)): q = Z_.setdefault(oben(i), [0.0, 0.0]); fl_ = sum((V(s.P[F0[i][k]]) - V(s.P[F0[i][0]])).cross(V(s.P[F0[i][k + 1]]) - V(s.P[F0[i][0]])).length for k in range(1, len(F0[i]) - 1)); q[0] += fl_ * (not s.dop[i]) * (s.F[i] == list(F0[i])[::-1]); q[1] += fl_ * (not s.dop[i]) * (s.F[i] == list(F0[i]))
        for i in range(len(F0)):
            q = Z_[oben(i)]
            if s.dop[i] and q[0] > 2 * q[1] and s.stoffe[s.m[i]] not in LAUB: s.F[i] = list(s.F[i])[::-1]; s.G[i] = list(s.G[i])[::-1]; s.dreh_ += 1
        n0 = len(s.F)
        for a in ('F', 'm', 'z', 'G', 'glatt', 'D', 'B', 'dop', 'FI'): setattr(s, a, [x for x, b in zip(getattr(s, a), B) if b])
        s.weg = n0 - len(s.F)
    def netz(s):
        s.verdeckt_weg(); benutzt = sorted({j for f in s.F for j in f}); neu = {j: i for i, j in enumerate(benutzt)}; s.P = [s.P[j] for j in benutzt]; s.F = [[neu[j] for j in f] for f in s.F]; s._bn = 0
        me = bpy.data.meshes.new(s.name); me.from_pydata([tuple(p) for p in s.P], [], s.F); me.validate(clean_customdata=False)
        for n in s.stoffe: me.materials.append(STOFFE[n])
        me.polygons.foreach_set('material_index', s.m); a = me.attributes.new('zu', 'FLOAT', 'FACE'); a.data.foreach_set('value', s.z); a = me.attributes.new('dichte', 'FLOAT', 'FACE'); a.data.foreach_set('value', s.D); a = me.attributes.new('blatt', 'INT', 'FACE'); a.data.foreach_set('value', s.B); a = me.attributes.new('fi', 'INT', 'FACE'); a.data.foreach_set('value', s.FI); a = me.attributes.new('doppelt', 'INT', 'FACE'); a.data.foreach_set('value', s.dop); g = me.uv_layers.new(name='G'); g.data.foreach_set('uv', [c for f in s.G for uv in f for c in uv]); me.uv_layers.new(name='UVMap')
        if s.mehr.get('naht'): b_ = bmesh.new(); b_.from_mesh(me); bmesh.ops.remove_doubles(b_, verts=b_.verts, dist=s.mehr['naht']); b_.to_mesh(me); b_.free(); s.glatt = [True] * len(me.polygons)   # aneinandergesetzte Wandstücke zu einer glatten Fläche verschweißen
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(s.mehr.get('winkel', 42)))
        fl = [i for i, q in enumerate(s.glatt) if not q]
        for i in fl: me.polygons[i].use_smooth = False
        o = bpy.data.objects.new(s.name, me); SC.collection.objects.link(o); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60; s.o = o; return o

def kurve(P, n=6):   # Catmull-Rom durch die Punkte
    P = [V(p) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; A = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; A += [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in (k / n for k in range(n))]
    return A + [P[-1]]
def spitzbogen(w, unten, kaempfer, spitze, n=8, zu=False):   # Spitzbogen der halben Breite w: [(x, z)] von links unten nach rechts unten
    h = spitze - kaempfer; c = (h * h - w * w) / (2 * w); r = w + c; e = math.atan2(h, c); L = [(-w, unten)] + [(c - r * math.cos(e * i / n), kaempfer + r * math.sin(e * i / n)) for i in range(n)] + [(0.0, spitze)]; return L + [(-x, z) for x, z in L[-2::-1]]
def rundbogen(w, unten, kaempfer, n=16): return [(-w, unten)] + [(-w * math.cos(pi * i / n), kaempfer + w * math.sin(pi * i / n)) for i in range(n + 1)] + [(w, unten)]
def lauf(werte, m): return [werte[min(int(x), len(werte) - 2)] + (werte[min(int(x), len(werte) - 2) + 1] - werte[min(int(x), len(werte) - 2)]) * (x - min(int(x), len(werte) - 2)) for x in (i * (len(werte) - 1) / (m - 1) for i in range(m))]

# ------------------------------------------------------------------ Vorschau, Bildlage, Backen, Ausgabe
def licht(staerke=3.0, himmel=('9fb8d8', 0.9), winkel=(0.75, 0.15, 0.6)):
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = hexf(himmel[0]); w.node_tree.nodes['Background'].inputs[1].default_value = himmel[1]; SC.world = w
    l = bpy.data.lights.new('s', 'SUN'); l.energy = staerke; l.angle = 0.05; o = bpy.data.objects.new('s', l); o.rotation_euler = winkel; SC.collection.objects.link(o)
def foto(datei, von, nach, b=960, h=600, proben=24, brenn=28):
    c = bpy.data.objects.get('kam')
    if not c: c = bpy.data.objects.new('kam', bpy.data.cameras.new('kam')); SC.collection.objects.link(c)
    c.location = von; c.rotation_euler = (V(nach) - V(von)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = brenn; c.data.clip_end = 500; SC.camera = c; SC.render.resolution_x, SC.render.resolution_y = b, h; SC.cycles.samples = proben; SC.cycles.use_denoising = True
    SC.render.image_settings.file_format = 'JPEG'; SC.render.filepath = datei; bpy.ops.render.render(write_still=True); SC.cycles.use_denoising = False
def bogenfoto(datei, namen=None, abstand=1.6, spalten=4, **k):   # alle Bausteine nebeneinander
    L = [b for b in BAUTEN if not namen or b.name in namen]; [setattr(b.o, 'hide_render', b not in L) for b in BAUTEN]; x = y = zeile = 0; B = 0
    for i, b in enumerate(L):
        o = b.o; xs = [v.co.x for v in o.data.vertices]; ys = [v.co.y for v in o.data.vertices]; w = max(xs) - min(xs); t = max(ys) - min(ys)
        if i % spalten == 0 and i: y += zeile + abstand; x = zeile = 0
        o.location = (x - min(xs), y - min(ys), 0); x += w + abstand; zeile = max(zeile, t); B = max(B, x)
    H = max(max(v.co.z for v in b.o.data.vertices) for b in L); d = max(B * 0.95, H * 1.6, y * 0.9); foto(datei, (B / 2 - d * 0.12, -d * 0.9, H * 0.5 + y * 0.45 + 0.6), (B / 2, y * 0.4, H * 0.45), **k)
    for b in L: b.o.location = (0, 0, 0)
def zaehle(): 
    for b in BAUTEN: me = b.o.data; me.calc_loop_triangles(); xs = [v.co for v in me.vertices]; print(f"{b.name:22s} {len(me.loop_triangles):6d} Dreiecke  {max(p.x for p in xs) - min(p.x for p in xs):5.1f} x {max(p.y for p in xs) - min(p.y for p in xs):5.1f} x {max(p.z for p in xs):5.1f}  -{b.weg} gedreht {b.dreh_} doppelt {sum(b.dop)} unten {b.rett}", flush=True)

def backe(gruppe, kante=2048, glutkante=None, rand=4, proben=(6, 2, 2), dichte=None):
    """alle Bausteine auf eine gemeinsame Bildlage packen und Farbe, Relief, Glut hineinbacken. dichte: Name -> Faktor für die Bildschärfe"""
    glutkante = glutkante or kante // 2; t0 = time.time(); O = [b.o for b in BAUTEN if b.o]; vl = bpy.context.view_layer
    for i, o in enumerate(O):   # für das Backen weit auseinander, damit sie sich nicht beschatten
        o.location = (0, 0, 0)
    bpy.ops.object.select_all(action='DESELECT')
    for o in O: o.select_set(True); vl.objects.active = o; o.data.uv_layers['UVMap'].active = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0.6, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    import numpy as np; from bpy_extras.mesh_utils import mesh_linked_uv_islands; eff = 0
    for b in BAUTEN:   # Schärfe je Insel: Bausteinfaktor × Stückfaktor × Rückseite (zeigt nach +y, von der Arena weg)
        me = b.o.data; me.uv_layers.active = me.uv_layers['UVMap']; l = me.uv_layers['UVMap'].data; a = np.empty(len(l) * 2, np.float32); l.foreach_get('uv', a); a = a.reshape(-1, 2); K = b.mehr.get('dichte', 1.0); d = me.attributes['dichte'].data; rk = b.mehr.get('rueck', 1.0); e0 = eff
        for insel in mesh_linked_uv_islands(me):
            fl = [me.polygons[i].area for i in insel]; S = sum(fl) or 1e-9; k = K * sum(d[i].value * f for i, f in zip(insel, fl)) / S; ny = sum(me.polygons[i].normal.y * f for i, f in zip(insel, fl)) / S; k *= rk if ny > 0.55 else 1; eff += S * k * k
            for i in insel: p = me.polygons[i]; a[p.loop_start:p.loop_start + p.loop_total] *= k
        l.foreach_set('uv', a.ravel()); print(f'  {b.name:20s} {eff - e0:6.0f} m² gewichtet', flush=True)
    vorbild, folgt = {}, []; rz = random.Random(5)   # Blätter gleicher Art teilen sich 40 Bildstücke, sonst fräßen sie ein Viertel der Fläche
    for b in BAUTEN:
        me = b.o.data; g = {}; [g.setdefault(q.value, []).append(i) for i, q in enumerate(me.attributes['blatt'].data) if q.value >= 0]
        fi = [q.value for q in me.attributes['fi'].data]
        for nr, fl in g.items():
            if nr in b.gl:   # gleiche Teile: Fläche für Fläche das Bildstück eines Vorbilds
                art, n_ = b.gl[nr]; V_ = vorbild.setdefault('=' + art, [])
                if len(V_) < n_: V_.append((b, {fi[i]: i for i in fl})); continue
                k0 = rz.randrange(n_); je = {}
                for i in fl:
                    for k in range(n_):
                        c, FF = V_[(k0 + k) % n_]; j = FF.get(fi[i])
                        if j is not None and c.o.data.polygons[j].loop_total == me.polygons[i].loop_total: je.setdefault((k0 + k) % n_, ([], [])); je[(k0 + k) % n_][0].append(i); je[(k0 + k) % n_][1].append(j); break
                folgt += [(b, a_, (V_[k][0], c_)) for k, (a_, c_) in je.items()]; continue
            art = (b.stoffe[me.polygons[fl[0]].material_index], len(fl), sum(me.polygons[i].loop_total for i in fl)); V_ = vorbild.setdefault(art, [])
            if len(V_) < 40: V_.append((b, fl))
            else: folgt.append((b, fl, V_[rz.randrange(40)]))
    weg_ = {(id(b), i) for b, fl, _ in folgt for i in fl}
    for b in BAUTEN: [setattr(q, 'select', (id(b), i) not in weg_) for i, q in enumerate(b.o.data.polygons)]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=rand / kante, margin_method='FRACTION', rotate=True, scale=True, shape_method='CONCAVE' if os.environ.get('GENAU') else 'AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    for b, fl, (c, fc) in folgt:
        u, w, P, Q = b.o.data.uv_layers['UVMap'].data, c.o.data.uv_layers['UVMap'].data, b.o.data.polygons, c.o.data.polygons
        for i, j in zip(fl, fc):
            for k in range(P[i].loop_total): u[P[i].loop_start + k].uv = w[Q[j].loop_start + k].uv
    fl = sum(p.area for o in O for p in o.data.polygons); print(f'Bildlage fertig {time.time() - t0:.0f}s, Fläche {fl:.0f} m², gewichtet {eff:.0f} m²', flush=True)
    for i, o in enumerate(O): o.location = (i * 60.0, 0, 0)
    ST = {s for b in BAUTEN for s in b.stoffe}; B = {}
    for art, k, nr, typ, p in (('farbe', kante, 1, 'EMIT', proben[0]), ('relief', kante, 0, 'NORMAL', proben[1]), ('glut', glutkante, 2, 'EMIT', proben[2])):
        im = bpy.data.images.new(gruppe + '_' + art, k, k, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color' if art == 'relief' else 'sRGB'; B[art] = im
        for n in ST:
            m = STOFFE[n]; weg(m, nr); t = m.node_tree; q = t.nodes.get('backziel') or t.nodes.new('ShaderNodeTexImage'); q.name = 'backziel'; q.image = im; q.select = True; t.nodes.active = q
        SC.cycles.samples = p; SC.render.bake.margin = rand; SC.render.bake.margin_type = 'EXTEND'; SC.render.bake.use_clear = True; t1 = time.time()
        bpy.ops.object.bake(type=typ, margin=rand, use_clear=True, normal_space='TANGENT', uv_layer='UVMap'); im.filepath_raw = f'{ZIEL}/{gruppe}_{art}.png'; im.file_format = 'PNG'; im.save(); print(f'{art} gebacken {time.time() - t1:.0f}s', flush=True)
    for n in ST: weg(STOFFE[n], 0)
    for o in O: o.location = (0, 0, 0)
    return B

def beidseitig(me):
    """Flächen mit dem Merkmal „doppelt“ bekommen eine gedrehte Rückseite mit demselben Bildstück"""
    import numpy as np; dop = [q.value for q in me.attributes['doppelt'].data]; N = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3); U = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['UVMap'].data.foreach_get('uv', U); U = U.reshape(-1, 2)
    me.calc_loop_triangles(); LT = me.loop_triangles; P = [tuple(v.co) for v in me.vertices]; F = [list(q.vertices) for q in LT]; L = [list(q.loops) for q in LT]; D = [i for i, q in enumerate(LT) if dop[q.polygon_index]]; neu = {}; reihe = [k for l in L for k in l]; vz = [1.0] * len(reihe)   # gleiche Dreiecke auf beiden Seiten, daran erkennt stufen.mjs die Paare
    for i in D:
        q = []
        for j in F[i][::-1]:
            if j not in neu: neu[j] = len(P); P.append(P[j])
            q.append(neu[j])
        F.append(q); reihe += L[i][::-1]; vz += [-1.0] * len(L[i])
    m2 = bpy.data.meshes.new(me.name); m2.from_pydata(P, [], F); m2.uv_layers.new(name='UVMap').data.foreach_set('uv', U[reihe].ravel()); m2.polygons.foreach_set('use_smooth', [True] * len(F)); m2.normals_split_custom_set([tuple(v) for v in (N[reihe] * np.array(vz, np.float32)[:, None])]); return m2

def eckenlicht(me, weit=3.0, kraft=0.75, strahlen=28, boden=True):
    """weiche Schatten unter Dächern und in Winkeln als Eckenfarbe: Anteil des freien Himmels über jeder Ecke"""
    from mathutils.bvhtree import BVHTree
    P = [v.co.copy() for v in me.vertices]; T_ = BVHTree.FromPolygons(P, [list(q.vertices) for q in me.polygons]); r = random.Random(7); RI = []
    while len(RI) < strahlen:
        d = V((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1)))
        if 0.1 < d.length < 1: RI.append(d.normalized())
    ce = [n.vector.copy() for n in me.corner_normals]; je = {}; aus = [1.0] * len(me.loops); lv = [l.vertex_index for l in me.loops]
    for i, n in enumerate(ce): je.setdefault((lv[i], round(n.x * 3), round(n.y * 3), round(n.z * 3)), []).append(i)
    for (v, *_), L in je.items():
        n = ce[L[0]]; p = P[v] + n * 0.03; zu = 0.0
        for d in RI:
            e = d if d.dot(n) > 0 else -d; h = T_.ray_cast(p, e, weit)
            if h[0] is not None: zu += 1 - 0.6 * h[3] / weit
            elif boden and e.z < -1e-3 and p.z / -e.z < weit: zu += 0.55 * (1 - p.z / -e.z / weit)
        w = max(0.0, 1 - kraft * min(1.0, 1.35 * zu / strahlen) ** 1.1)
        for i in L: aus[i] = w
    a = me.color_attributes.new('Licht', 'BYTE_COLOR', 'CORNER'); a.data.foreach_set('color', [c for w in aus for c in (w, w * 0.985 + 0.015 * w, min(1, w * 0.97 + 0.03), 1.0)]); me.color_attributes.active_color = a

def ausgabe(gruppe, B, name=None, glutkraft=1.0, stufen=None, licht_=None):   # Fernstufen macht stufen.mjs
    """GLB: je Baustein ein Knoten mit dem gemeinsamen Stoff; dazu gröbere Fassungen <Name>_mittel und <Name>_fern"""
    m = bpy.data.materials.new(gruppe); m.use_nodes = True; N = Netz(m); uv = N.n('ShaderNodeUVMap', uv_map='UVMap').outputs[0]; f = N.n('ShaderNodeTexImage', {'Vector': uv}, image=B['farbe']); r = N.n('ShaderNodeTexImage', {'Vector': uv}, image=B['relief']); b = N.n('ShaderNodeBsdfPrincipled', {'Base Color': f.outputs[0], 'Normal': N.n('ShaderNodeNormalMap', {'Color': r.outputs[0]}).outputs[0], 'Roughness': 0.9, 'Metallic': 0.0}); N.t.links.new(b.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    if B.get('glut'): N.an(b.inputs['Emission Color'], N.n('ShaderNodeTexImage', {'Vector': uv}, image=B['glut']).outputs[0]); b.inputs['Emission Strength'].default_value = glutkraft
    bpy.ops.object.select_all(action='DESELECT'); dg = bpy.context.evaluated_depsgraph_get(); L = []
    for q in BAUTEN:
        for anh, k in [('', 1.0)] + [(a, w) for a, w in (stufen or {}).items()]:
            o = q.o; d = None
            if k < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, k * q.mehr.get('grob', 1)); d.use_collapse_triangulate = True; o.modifiers.move(len(o.modifiers) - 1, 0)
            dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
            if d: o.modifiers.remove(d)
            me = beidseitig(me)
            if licht_: eckenlicht(me, **licht_)
            me.materials.clear(); me.materials.append(m); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); [me.uv_layers.remove(me.uv_layers[u]) for u in ['G'] if u in me.uv_layers]
            [me.attributes.remove(me.attributes[z]) for z in ('zu', 'dichte', 'blatt', 'doppelt', 'fi') if z in me.attributes]; n = bpy.data.objects.new(q.name + anh, me); SC.collection.objects.link(n); n.select_set(True); L.append(n)
            for a, w in (q.mehr.get('extras') or {}).items(): n[a] = w if isinstance(w, str) else json.dumps(w)
    for q in BAUTEN: q.o.name = 'alt_' + q.name
    for q in L: q.name = q.name.split('.')[0]
    for anh, mass in (('', {}), ('_mobil', {'farbe': 2048, 'relief': 1024, 'glut': 1024})):   # Quest: gleiche Netze und Farbe, Relief und Glut kleiner
        for a, k in mass.items():
            if B.get(a) and B[a].size[0] > k: B[a].scale(k, k)
        datei = f'{ZIEL}/{name or gruppe}{anh}.glb'; bpy.ops.export_scene.gltf(filepath=datei, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_extras=True, export_yup=True, export_apply=False, export_normals=True, export_vertex_color='ACTIVE', export_tangents=False, export_materials='EXPORT', export_animations=False)
        print('geschrieben', datei, os.path.getsize(datei) // 1024, 'KB', flush=True)
