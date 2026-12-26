# Eichbart Schritt 3: Knochen, Gewichte, GLB schreiben. raus.py <Stufe> [Größe Farbe] [Güte]
import sys, pickle, io, numpy as np; from feld import *; from teile import *; from PIL import Image; from glb import Glb; from kopf import On, Dn, Vn, hp
st = int(sys.argv[1]); d = pickle.load(open('../aus/bau%d.pkl' % st, 'rb')); F, B, Tk, tl, K, Ki, Sc, Ba, H, HG, G, Kr, Ge = pickle.load(open('../aus/felder.pkl', 'rb'))
fm = np.mean([HG[i][4] for i in range(4)], 0); fb = np.mean([HG[i][13] for i in range(4)], 0)
KN = [('Root', None, (0, 0, 0)), ('Hip', 'Root', (0, 2.5, -0.15)), ('Chest', 'Hip', (0, 3.15, -0.15)), ('Heart', 'Chest', (0, 3.34, 1.0)), ('Kranz', 'Chest', (0, 4.35, -1.0)), ('Head', 'Chest', (0, 4.85, 0.55)), ('Jaw', 'Head', (0, 4.88, 1.0)), ('Bart', 'Jaw', (0, 4.6, 1.5)), ('BartU', 'Bart', (0, 4.1, 1.7)), ('Schurz0', 'Hip', (0, 2.55, 0.95)), ('Schurz1', 'Hip', (0, 2.55, -1.05))]
for s, z in ((-1, '-1'), (1, '1')):
    f = lambda p: (p[0] * s, p[1], p[2]); KN += [('Bart' + z, 'Head', f((0.62, 4.82, 1.86))), ('Lid' + z, 'Head', f((0.36, 5.3, 1.565))), ('Braue' + z, 'Head', f((0.12, 5.5, 1.7))), ('Geweih' + z, 'Head', f((0.42, 5.98, 0.72))), ('Laterne' + z, 'Geweih' + z, f(Ge['haupt'][21] + A(0, -0.1, 0))), ('Platte' + z, 'Chest', f((1.45, 4.75, -0.05))),
        ('Arm' + z, 'Chest', f(J['Arm'])), ('Elbow' + z, 'Arm' + z, f(J['Elbow'])), ('Hand' + z, 'Elbow' + z, f(J['Hand'])), ('Finger' + z, 'Hand' + z, f(fm)), ('FingerB' + z, 'Finger' + z, f(fb)), ('Daumen' + z, 'Hand' + z, f(HG['D'][6])), ('Leg' + z, 'Hip', f(J['Leg'])), ('Knee' + z, 'Leg' + z, f(J['Knee'])), ('Foot' + z, 'Knee' + z, f(J['Foot']))]
NR = {n: i for i, (n, _, _) in enumerate(KN)}; NB = len(KN)
def gewicht(p, W, name, w): W[:, NR[name]] += w
def leibg(p):   # Gewichte der Körperhaut
    W = np.zeros((len(p), NB), np.float32); x, y, z = p.T; dR = Tk.wert(p, tl['Rumpf']); rest = np.ones(len(p), np.float32)
    for s in (-1, 1):
        t = '1' if s > 0 else '-1'; q = p * A(s, 1, 1); m = (x * s > 0); dA, dB = Tk.wert(p, tl['Arm' + t]), Tk.wert(p, tl['Bein' + t]); a = np.clip(0.5 + (np.minimum(dR, dB) - dA) / 0.55, 0, 1) * m * weich(1.0, 1.5, q[:, 0]); a *= weich(-0.02, 0.12, dB); a = a * a * (3 - 2 * a); e1, e2 = norm(J['Elbow'] - J['Arm']), norm(J['Hand'] - J['Elbow']); el = weich(-0.32, 0.3, (q - J['Elbow'] - A(0.06, 0, -0.05)) @ norm(e1 + e2)); ha = weich(-0.12, 0.3, (q - J['Hand']) @ e2)
        gewicht(p, W, 'Arm' + t, a * (1 - el)); gewicht(p, W, 'Elbow' + t, a * el * (1 - ha)); gewicht(p, W, 'Hand' + t, a * el * ha); rest = rest - a
        b = np.clip(0.5 + (dR - dB) / 0.6, 0, 1) * (1 - a) * weich(3.0, 2.3, y); b = b * b * (3 - 2 * b); b *= weich(-0.06, 0.2, q[:, 0]); kn = weich(0.3, -0.3, (y - J['Knee'][1])); fu = weich(0.18, -0.16, y - J['Foot'][1])
        gewicht(p, W, 'Leg' + t, b * (1 - kn)); gewicht(p, W, 'Knee' + t, b * kn * (1 - fu)); gewicht(p, W, 'Foot' + t, b * kn * fu); rest = rest - b
    ch = weich(2.6, 3.5, y); rest = np.maximum(rest, 0); gewicht(p, W, 'Hip', rest * (1 - ch)); gewicht(p, W, 'Chest', rest * ch); return W
def abstand(p, L): return np.min([lang(p - x) for x in np.asarray(L)], 0)
def gewichte(m, p, s):
    n = m['name']; t = '1' if s > 0 else '-1'; W = np.zeros((len(p), NB), np.float32); q = p * A(s, 1, 1); x, y, z = q.T; g = lambda k, w: gewicht(p, W, k, w)
    if n in ('Glieder', 'RumpfL', 'RumpfR') or n.startswith('Ranke'): return leibg(p)
    if n in ('Efeu', 'Ellbogenlaub'):   # jedes Blatt fest an der Stelle seines Stiels
        u = np.cumsum(np.r_[True, np.any(np.diff(m['q'][:, 2]) != 0) & (np.diff(m['q'][:, 2]) != 0)]) - 1; c = np.stack([np.bincount(u, p[:, i]) / np.bincount(u) for i in range(3)], -1).astype(np.float32); return leibg(c)[u]
    if n == 'Kopf':
        c = weich(5.0, 4.5, y) * weich(0.95, 0.35, z); g('Chest', c); r = 1 - c
        for s2, t2 in ((1, '1'), (-1, '-1')): b = 0.85 * weich(0.34, 0.12, abstand(p, spline([(s2 * 0.12, 5.55, 1.8), (s2 * 0.47, 5.76, 1.7), (s2 * 0.78, 6.0, 1.36), (s2 * 0.98, 6.2, 1.02)], 12))) * weich(-0.02, 0.14, p[:, 0] * s2) * r; g('Braue' + t2, b); r = r - b
        g('Head', r); return W
    if n == 'Kiefer': h = weich(4.8, 5.0, y) * weich(1.15, 0.9, z); g('Head', h * 0.6); g('Jaw', 1 - h * 0.6); return W
    if n == 'Bart': a, b = weich(4.7, 4.3, y), weich(4.25, 3.75, y); k = weich(4.6, 4.95, y) * 0.6; g('Head', k); g('Jaw', (1 - a) * (1 - k)); g('Bart', a * (1 - b) * (1 - k)); g('BartU', a * b * (1 - k)); return W
    if n == 'Schnauz':
        b = weich(4.9, 4.4, y) * weich(0.3, 0.6, abs(p[:, 0])); g('Head', 1 - b); g('Bart1', b * (p[:, 0] > 0)); g('Bart-1', b * (p[:, 0] <= 0)); return W
    if n == 'Hand':
        D_ = np.array([abstand(q, HG[i]) for i in range(4)]); D_f = D_.min(0); Dd = abstand(q, HG['D']); L = np.concatenate([HG[i] for i in range(4)]); U = np.tile(np.arange(len(HG[0])) / (len(HG[0]) - 1), 4); u = U[np.argmin(np.linalg.norm(q[:, None] - L[None], axis=-1), 1)]; ud = np.argmin(np.linalg.norm(q[:, None] - HG['D'][None], axis=-1), 1) / (len(HG['D']) - 1)
        dau = weich(0.05, -0.08, Dd - D_f) * weich(0.05, 0.3, ud) * weich(0.45, 0.3, Dd); fi = (1 - dau) * weich(0.06, 0.2, u) * weich(0.5, 0.34, D_f); bb = weich(0.36, 0.52, u); r = 1 - dau - fi; el = weich(-0.15, -0.5, (q - J['Hand']) @ Dn) * r; g('Daumen' + t, dau); g('Finger' + t, fi * (1 - bb)); g('FingerB' + t, fi * bb); g('Elbow' + t, el); g('Hand' + t, r - el); return W
    if n == 'Geweih': g('Geweih' + t, 1); return W
    if n == 'Kranz': g('Kranz', 1); return W
    k = m['knochen']; k = k if k in NR else k + ('1' if (s > 0) else '-1'); g(k, 1); return W
V, N, U, Fa, Jo, We = [], [], [], [], [], []; o = 0
for m in d['netze']:
    for s in ((1, -1) if m['spiegel'] else (1,)):
        p = m['v'] * A(s, 1, 1); W = gewichte(m, p, s); i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6); w8 = np.floor(w * 255 + 0.5).astype(int); w8[:, 0] += 255 - w8.sum(1); i = np.where(w8 > 0, i, 0); V.append(p); N.append(m['n'] * A(s, 1, 1)); U.append(m['uv']); Fa.append((m['f'] if s > 0 else m['f'][:, ::-1]) + o); Jo.append(i.astype(np.uint8)); We.append(w8.astype(np.uint8)); o += len(p)
V, N, U, Fa, Jo, We = [np.concatenate(x) for x in (V, N, U, Fa, Jo, We)]; print('Ecken', len(V), 'Dreiecke', len(Fa), 'Knochen', NB, 'Höhe', V[:, 1].min().round(2), V[:, 1].max().round(2))
g = Glb(); J_ = g.J; gr = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; gu = int(sys.argv[3]) if len(sys.argv) > 3 else 86
def webp(datei, gr, gu): b = io.BytesIO(); im = Image.open(datei); im = im if im.size[0] == gr else im.resize((gr, gr), Image.LANCZOS); im.save(b, 'WEBP', quality=gu, method=5); print(datei, gr, len(b.getvalue()) // 1024, 'KB'); return b.getvalue()
J_['textures'] = []; bild = lambda f, gr, gu, n: (J_['textures'].append({'source': None, 'extensions': {'EXT_texture_webp': {'source': g.bild(webp(f, gr, gu), 'image/webp', n)}}}), J_['textures'][-1].pop('source'), len(J_['textures']) - 1)[-1]
mat = {'name': 'Runes', 'pbrMetallicRoughness': {'baseColorTexture': {'index': bild('../aus/farbe%d.png' % st, gr, gu, 'Farbe')}, 'metallicFactor': 0, 'roughnessFactor': 0.82}, 'emissiveTexture': {'index': bild('../aus/glut%d.png' % st, gr // 2, gu, 'Glut')}, 'emissiveFactor': [1, 1, 1]}
if st: mat['normalTexture'] = {'index': bild('../aus/relief1.png', gr, 88, 'Relief')}
J_['materials'] = [mat]; J_['extensionsUsed'] = ['EXT_texture_webp']; J_['extensionsRequired'] = ['EXT_texture_webp']
J_['meshes'] = [{'name': 'Eichbart', 'primitives': [{'attributes': {'POSITION': g.feld(V.astype('f4'), 34962, True), 'NORMAL': g.feld(norm(N).astype('f4'), 34962), 'TEXCOORD_0': g.feld(U.astype('f4'), 34962), 'JOINTS_0': g.feld(Jo, 34962), 'WEIGHTS_0': g.feld(We, 34962, norm=True)}, 'indices': g.feld(Fa.reshape(-1).astype('u2' if len(V) < 65536 else 'u4'), 34963), 'material': 0}]}]
ort = {n: np.array(p, float) for n, _, p in KN}; IB = []
for n, par, p in KN: J_['nodes'].append({'name': n, 'translation': [float(x) for x in (ort[n] - (ort[par] if par else 0))]}); M = np.eye(4); M[:3, 3] = -ort[n]; IB.append(M.T.reshape(-1))
for i, (n, par, _) in enumerate(KN):
    if par: J_['nodes'][NR[par]].setdefault('children', []).append(i)
J_['skins'] = [{'joints': list(range(NB)), 'inverseBindMatrices': g.feld(np.array(IB, 'f4')), 'skeleton': 0}]; J_['nodes'].append({'name': 'Eichbart', 'mesh': 0, 'skin': 0}); J_['scenes'][0]['nodes'] = [0, NB]
t = g.feld(np.array([0, 1], 'f4'), None, True); J_['animations'] = [{'name': 'Idle', 'samplers': [{'input': t, 'output': g.feld(np.array([[0, 0, 0, 1]] * 2, 'f4')), 'interpolation': 'LINEAR'}], 'channels': [{'sampler': 0, 'target': {'node': i, 'path': 'rotation'}} for i in range(1)]}]
g.schreibe('../aus/roh%d.glb' % st); print('geschrieben')
