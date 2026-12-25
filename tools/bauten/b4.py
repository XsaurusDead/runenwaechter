# Bauten der Ebene 4: die versunkene Oasenstadt. Lehmhäuser mit Dachgärten, Windfang und Fliesenkuppel, Turmhaus, Basar, Palast, Lapistor, Sonnenturm, Aquädukt mit Schöpfrad.
# Aufruf: python3 b4.py [schau|backe]   (NUR=HausA,Tor · SICHT='[[von, nach]]'); GRUPPE=b4 Häuser und Markt, GRUPPE=b4d Großbauten (b4_stadt.py, eigene Bildlage)
from hausteile import *
import zeichen as Z, hiero as H, boden as B, numpy as np
WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'; NUR = set((os.environ.get('NUR') or '').split(',')) - {''}; GRUPPE = os.environ.get('GRUPPE', 'b4')
def will(n): return not NUR or n in NUR

# ---- Bilder: Fliesen, Schuppen, Friese, Gitterwerk, Teppiche (u nach rechts, v nach oben)
lin, ss, mix = B.lin, B.ss, B.mix
def feld(b=512, h=None): h = h or b; return np.meshgrid((np.arange(b) + .5) / b, 1 - (np.arange(h) + .5) / h)
def acht(x, y): return np.minimum(np.maximum(np.abs(x), np.abs(y)), (np.abs(x) + np.abs(y)) / 2 ** 0.5)   # Abstand im achtzackigen Stern
def strich(d, b): return 1 - ss(b * 0.6, b, np.abs(d))
def streu(i, j): return np.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1
def sternfliesen(name, f, n=2):   # Sterne und Kreuze; f = (Stern, Kreuz, Linie, Blüte)
    u, v = feld(); X, Y = u * n, v * n; x, y = X % 1 - .5, Y % 1 - .5; d = acht(x, y); r, w = np.hypot(x, y), np.arctan2(y, x); xe, ye = (X + .5) % 1 - .5, (Y + .5) % 1 - .5; re, we = np.hypot(xe, ye), np.arctan2(ye, xe)
    C = mix(lin(f[1]) * np.ones((*u.shape, 3)), lin(f[0]), 1 - ss(.330, .338, d)); C = C * (0.86 + 0.28 * streu(np.floor(X), np.floor(Y)) * (d < .334) + 0.14 * (d >= .334))[..., None]
    C = mix(C, lin(f[3]), 1 - ss(.0, .012, r - .20 * (0.72 + 0.28 * np.cos(8 * w)))); C = mix(C, lin(f[2]), 1 - ss(.045, .055, r)); C = mix(C, lin(f[3]), 1 - ss(0, .012, re - .13 * (0.6 + 0.4 * np.cos(4 * we)))); C = mix(C, lin(f[2]), strich(d - .338, .016)); return buntbild(name, np.clip(C, 0, 1))
def schuppen(name, hell, dunkel, rand, n=4):   # glasierte Dachschuppen, vier je Meter
    u, v = feld(); X, Y = u * n, v * n; C = lin(dunkel) * np.ones((*u.shape, 3))
    for j in range(n, -2, -1)[::-1]:
        for i in range(-1, n + 1):
            cx, cy = i + .5 + .5 * (j % 2), j + .92; d = np.hypot((X - cx) / .56, (Y - cy) / .98); innen = (d < 1) & (Y <= cy + .02); t = np.clip((cy - Y) / .98, 0, 1); q = streu(i % n, j % n); F_ = mix(lin(dunkel) * np.ones((*u.shape, 3)), lin(hell), np.clip(.18 + .72 * t + .35 * (q - .5), 0, 1)); F_ = mix(F_, lin(rand), ss(.88, .95, d)); F_ = mix(F_, np.ones(3), .45 * np.exp(-(((X - cx + .16) / .10) ** 2 + ((Y - cy + .58) / .16) ** 2))); C = np.where(innen[..., None], F_, C)
    return buntbild(name, np.clip(C, 0, 1))
def lotusband(name, grund, f1, f2, gold, n=2):   # Fries: Blüten und Knospen zwischen Goldleisten; Bild 2:1
    u, v = feld(768, 384); C = lin(grund) * np.ones((*u.shape, 3))
    for k in range(2):
        x = (u * n + .5 * k) % 1 - .5; y = v - .20; r, w = np.hypot(x * 2 / n * 1.0, y), np.arctan2(x * 2 / n, y); q = .46 if k == 0 else .30
        for m, wk in enumerate((-.95, -.5, .5, .95, 0) if k == 0 else (0,)): dw = w - wk; b = r * np.sin(dw); l = r * np.cos(dw); t = np.clip(l / q, 0, 1); z = np.abs(b) - (.085 if k == 0 else .10) * np.sin(pi * t ** .8) ** .8; m_ = (1 - ss(0, .008, z)) * (l > 0) * (l < q); C = mix(C, lin(f1 if (m + k) % 2 else f2), m_); C = mix(C, lin(gold), strich(z, .010) * (l > 0.02) * (l < q))
    for a, b in ((0, .10), (.90, 1.0)): C = mix(C, lin(gold), ((v >= a) & (v <= b)).astype(float))
    for y0 in (.05, .95): C = mix(C, lin(grund), 1 - ss(.026, .032, np.hypot(((u * 12) % 1 - .5) / 6, v - y0)))
    return buntbild(name, np.clip(C, 0, 1))
def gitterwerk(name, holz, unten, oben, n=(4, 8)):   # Maschrabija: Holzgitter aus Sternen, warmes Licht dahinter
    u, v = feld(256, 512); x, y = (u * n[0]) % 1 - .5, (v * n[1]) % 1 - .5; d = acht(x, y); g = np.maximum(strich(d - .32, .075), np.maximum(strich(np.abs(x) - .5, .06), strich(np.abs(y) - .5, .06)) * (d > .32)); g = np.maximum(g, strich(np.hypot(x, y) - .13, .055)); g = np.maximum(g, strich(np.abs(x) - np.abs(y), .05) * (d > .32))
    L_ = np.array(unten) * (1 - v[..., None]) + np.array(oben) * v[..., None]; hell = .55 + .5 * np.exp(-((u - .5) ** 2 * 5 + (v - .42) ** 2 * 5)); C = L_ * hell[..., None] * (1 - g)[..., None] + lin(holz) * g[..., None] * .9
    return buntbild(name, np.clip(C, 0, 1)), buntbild(name + '_g', np.clip(L_ * (hell * (1 - g))[..., None], 0, 1))
def mondglas(name, farben, n=7):   # Halbrundes Buntglas mit Gipsstegen
    u, v = feld(384, 192); x, y = (u - .5) * 2, v; r, w = np.hypot(x, y), np.arctan2(y, x) / pi; s_ = (w * n) % 1 - .5; k = np.floor(w * n).astype(int); C = np.ones((*u.shape, 3)) * lin('f4e8cc'); G = np.zeros_like(C)
    for ra, rb, o in ((.30, .60, 0), (.66, .94, 1)): F_ = np.stack([lin(f) for f in farben])[(k + o) % len(farben)]; m_ = (1 - ss(0, .02, np.abs(s_) * w.clip(.2, 1) * 0 + np.abs(s_) - .40)) * (r > ra) * (r < rb); C = mix(C, F_, m_); G = mix(G, F_, m_)
    m_ = 1 - ss(.22, .24, r); C = mix(C, lin(farben[0]), m_); G = mix(G, lin(farben[0]), m_); return buntbild(name, C), buntbild(name + '_g', np.clip(G * 1.1, 0, 1))
def teppichbild(name, grund, f1, f2, hell, art=0):   # Knüpfteppich: Borten, Ecken, Medaillon
    u, v = feld(256, 384); x, y = (u - .5) * 2, (v - .5) * 3; ex, ey = 1 - np.abs(x), 1.5 - np.abs(y); e = np.minimum(ex, ey); C = lin(grund) * np.ones((*u.shape, 3)); d = acht(x * 1.0, y * (.62 if art != 1 else .5))
    for q, f in ((.62, f1), (.52, hell), (.48, f2), (.34, hell), (.31, f1), (.17, f2), (.09, hell)): C = mix(C, lin(f), 1 - ss(0, .012, d - q))
    for k in (-1, 1): dd = acht(x, y - k * .98); [C := mix(C, lin(f), 1 - ss(0, .012, dd - q)) for q, f in ((.16, hell), (.12, f1), (.05, hell))]
    C = mix(C, lin(f1), (ex + ey < .62).astype(float)); C = mix(C, lin(hell), strich(ex + ey - .62, .02)); t = np.where(ex < ey, y, x) * 6; z = np.abs(t % 1 - .5) * 2; C = mix(C, lin(f2), (e < .24).astype(float)); C = mix(C, lin(hell), ((e < .21) & (e > .05) & ((e - .05) / .16 < z)).astype(float)); C = mix(C, lin(f1), ((e < .17) & (e > .05) & ((e - .05) / .12 < z - .3)).astype(float))
    for q in (.245, .04): C = mix(C, lin(hell), strich(e - q, .012))
    web = .90 + .10 * np.sin(v * 384 * pi / 1.5); return buntbild(name, np.clip(C * web[..., None] * (.9 + .2 * B.fbm(u * 9, v * 14, 3, 7))[..., None], 0, 1))
def streifen(name, *f): u, v = feld(256, 8); k = np.floor(u * len(f) * 2).astype(int) % len(f); return buntbild(name, np.stack([lin(q) for q in f])[k])
GI, GG = gitterwerk('gitterw', '4a2a14', (1.0, .62, .20), (1.0, .82, .42)); MO, MG = mondglas('mondglas', ('ff9a2c', '2c7cf0', 'e8402c', '34c47c', 'f4c840')); G_SKA = Z.Blatt(512, 512); H.glyphe(G_SKA, 4, .5, .5, .40); G_SKA = bild('skara', G_SKA.feld(.8)); q_ = Z.Blatt(512, 512); H.glyphe(q_, 1, .5, .5, .42); G_AUGE = bild('auge', q_.feld(.8))
M_KEHL, M_SOCKEL, M_FLUG = buntbild('kehl', H.kehlband()), buntbild('sockel', H.sockelband()), buntbild('flug', H.fluegelbild())

# ---- Stoffe
SAND = [(0, '8a6238'), (0.35, 'b88a50'), (0.7, 'd8b074'), (1, 'f0d8a4')]; LEHM = [(0, '96683c'), (0.4, 'c08c54'), (0.75, 'dcb078'), (1, 'f0d0a0')]; KALK = [(0, 'bca47c'), (0.4, 'dcc8a0'), (0.75, 'f0e2c4'), (1, 'fffaea')]; HOLZ = [(0, '3c2212'), (0.4, '643c1c'), (0.75, '94602e'), (1, 'c08c50')]; STAUB = ('b88c50', 'e4c48c', 0.12, 0.4)
st = dict(stueck=0.16, kante=('fff2d4', 0.5), fuge=('2c1a0c', 0.75), belag=STAUB, fuss=('b08c5c', 0.9, 0.45), relief=0.6, tiefe=0.05)
stoff('sand', SAND, 0.8, ader=('8a5c30', 0.03, 0.3, 0.9), **st); stoff('sandq', SAND, 0.8, **{**st, 'ziegel': (0.92, 0.44, 0.02, 0.42, 'G')}); stoff('kalk', KALK, 0.8, ader=('b89058', 0.025, 0.3, 0.8), **st)
lh = {**st, 'stueck': 0.08, 'relief': 0.7, 'tiefe': 0.045, 'fugenweite': 0.5}; stoff('lehm', LEHM, 0.9, ader=('7c5028', 0.012, 0.75, 0.55), **lh); stoff('kalkputz', KALK, 0.9, ader=('a88450', 0.010, 0.6, 0.5), **lh); stoff('lehmq', LEHM, 1.0, **{**lh, 'ziegel': (0.42, 0.15, 0.016, 0.5, 'G')}); stoff('terra', [(0, 'a04c28'), (0.5, 'cc7440'), (1, 'eca468')], 0.9, ader=('6c2c14', 0.012, 0.6, 0.55), **lh)
hz_ = dict(stueck=0.30, kante=('ecc48c', 0.45), fuge=('180c06', 0.7), fugenweite=0.3, relief=0.7, tiefe=0.05, belag=('a88450', 'd4b078', 0.06, 0.4)); stoff('holz', HOLZ, 1.6, streck=(3.2, 3.2, 0.5), **hz_); stoff('holzx', HOLZ, 1.6, streck=(0.5, 3.2, 3.2), **hz_); stoff('holzy', HOLZ, 1.6, streck=(3.2, 0.5, 3.2), **hz_); stoff('brett', HOLZ, 1.6, streck=(3.2, 3.2, 0.5), **{**hz_, 'stueck': 0.15, 'ziegel': (0.26, 6.0, 0.013, 0.5, 'G')}); stoff('hirn', [(0, '7c5028'), (0.5, 'b48848'), (1, 'e0bc80')], 2.0, stueck=0.2, fuge=('281408', 0.6))
stoff('gold', [(0, '8a5410'), (0.5, 'd29a2c'), (1, 'ffdc74')], 1.5, stueck=0.16, kante=('fff6c8', 0.9), fuge=('2a1404', 0.8), glanz=('fff0b0', 0.75, '6a3c0c'), relief=0.4, tiefe=0.03); stoff('messing', [(0, '6a3c10'), (0.5, 'b87a28'), (1, 'eec05c')], 1.5, stueck=0.1, kante=('ffeeb0', 0.9), fuge=('1e0e04', 0.7), fugenweite=0.3, glanz=('ffe49a', 0.7, '4c280a'), relief=0.4, tiefe=0.03); stoff('eisen', [(0, '2a2624'), (0.5, '4c4644'), (1, '847c78')], 2.0, stueck=0.1, kante=('e0d0bc', 0.7), fuge=('0a0604', 0.7), fugenweite=0.2, relief=0.4, tiefe=0.03)
gls = dict(stueck=0.10, kante=('ffffff', 0.4), fuge=('04141c', 0.7), fugenweite=0.3, relief=0.3, tiefe=0.02, koerner=0.2); stoff('tuerkis', [(0, '0c5a5c'), (0.5, '1c9c98'), (1, '70e0d0')], 1.6, **gls); stoff('lapis', [(0, '0c1c5c'), (0.45, '1a3694'), (0.8, '2c56c4'), (1, '5c88ea')], 1.4, ader=('d8a848', 0.018, 0.5, 1.6), **gls)
def malerei(n, im, glut=None, ramp=KALK, **m): stoff(n, ramp, 1.0, **{**gls, 'stueck': 0.05, **m}, gemaelde=dict(farbe=im, rand='REPEAT', deck=0.96, **(dict(glut=glut) if glut else {})))
malerei('sternf', sternfliesen('sternf', ('18a09c', '183a9c', 'e8bc58', 'f8f0d8'))); malerei('sternk', sternfliesen('sternk', ('f4e8cc', '1c8c98', 'd8a040', 'c04c28'))); malerei('sternb', sternfliesen('sternb', ('2450b8', '101c58', 'e8bc58', '3cc4bc')))
malerei('schupt', schuppen('schupt', '30c0b4', '0c5c68', 'e4b858')); malerei('schupb', schuppen('schupb', '3468d8', '101c60', 'e4b858')); malerei('schupg', schuppen('schupg', 'ffd468', 'a06414', 'fff0b4'))
malerei('lotus', lotusband('lotus', '142c80', '34c0b4', 'f8ecd0', 'e4b450')); malerei('lotusr', lotusband('lotusr', 'f0e0bc', 'b83c20', '1c8c94', 'c88c30')); malerei('kehle', M_KEHL); malerei('sockelbild', M_SOCKEL); malerei('flugbild', M_FLUG)
stoff('gitterw', HOLZ, 1.4, stueck=0, relief=0.5, tiefe=0.03, gemaelde=dict(farbe=GI, glut=GG), fuge=('140a04', 0.5), fugenweite=0.2); stoff('mondglas', KALK, 1.0, stueck=0, relief=0.3, tiefe=0.02, gemaelde=dict(farbe=MO, glut=MG), fuge=('2c1a0c', 0.5), fugenweite=0.2)
tx = dict(stueck=0.06, kante=('ffffff', 0.3), fuge=('2c1008', 0.6), fugenweite=0.25, relief=0.5, tiefe=0.03)
for n, f in (('teppa', ('a02418', '183878', 'e0a030', 'f8e8c8')), ('teppb', ('1c4a78', 'b03420', '38a498', 'f4dca8')), ('teppc', ('cc7c24', '6c1c3c', '1c7480', 'fcecc4'))): stoff(n, KALK, 1.0, **{**tx, 'gemaelde': dict(farbe=teppichbild(n, *f, art=len(n) and ord(n[-1]) - 97), deck=0.97)})
for n, f in (('markr', ('c83c24', 'f8e8c8')), ('markb', ('1c5c9c', 'f4e4c0', '38b0a4', 'f4e4c0')), ('marko', ('e88c24', '8c2450', 'f8dc9c'))): malerei(n, streifen(n, *f), **tx)
for n, r in (('stoffrot', ('8c1c18', 'c83c2c', 'ec8060')), ('stoffblau', ('143c74', '2c70b4', '78b8e4')), ('stoffgelb', ('b0701c', 'e8a834', 'fce090')), ('stoffhell', ('c4a878', 'e8d4a8', 'fcf0d0')), ('stofflila', ('4c1c58', '8c3c94', 'cc84cc')), ('stoffgruen', ('145048', '2c9480', '7cd4b8'))): stoff(n, [(0, r[0]), (0.5, r[1]), (1, r[2])], 1.6, **tx)
stoff('laub', [(0, '1c4c20'), (0.45, '3c7c2c'), (0.8, '78b03c'), (1, 'b8dc68')], 2.0, stueck=0.4, kante=('f0ffc0', 0.4), fuge=('0a1c08', 0.7), fugenweite=0.2, relief=0.6, tiefe=0.04); stoff('bluete', [(0, 'c02464'), (0.5, 'f0508c'), (1, 'ffb0cc')], 2.0, stueck=0.4, kante=('ffffff', 0.4), fuge=('4c0820', 0.6), fugenweite=0.2); stoff('datteln', [(0, '7c3410'), (0.5, 'c06820'), (1, 'f0a840')], 3.0, stueck=0.3, relief=0.9, tiefe=0.05, fuge=('2c1004', 0.8), fugenweite=0.15)
stoff('ton', [(0, '8c4420'), (0.5, 'c47040'), (1, 'eca874')], 1.6, stueck=0.4, ton=0.03, kante=('ffe4c4', 0.5), fuge=('2c1008', 0.7), fugenweite=0.3, belag=STAUB, relief=0.4, tiefe=0.03); stoff('korb', [(0, '7c5828'), (0.5, 'b88c48'), (1, 'e8c884')], 3.0, stueck=0.25, streck=(0.6, 0.6, 3.0), relief=0.9, tiefe=0.04, fuge=('2c1a08', 0.7), fugenweite=0.15)
for n, r in (('gewrot', ('a01c0c', 'd84818', 'fc8c48')), ('gewgelb', ('b87808', 'f0b020', 'ffe47c')), ('gewgruen', ('4c6418', '88a034', 'c8d878'))): stoff(n, [(0, r[0]), (0.5, r[1]), (1, r[2])], 4.0, stueck=0.1, koerner=0.8, relief=0.7, tiefe=0.03, fuge=('2c1408', 0.4), fugenweite=0.2)
stoff('lampe', [(0, 'ffb850'), (1, 'fff0b8')], 2.0, glut=('ff9830', 'ffe098'), fuge=('301808', 0.4)); stoff('lampet', [(0, '30c8c0'), (1, 'b8fff0')], 2.0, glut=('18a8a0', '78f0e0'), fuge=('082828', 0.4)); stoff('lamper', [(0, 'ff5030'), (1, 'ffb890')], 2.0, glut=('e83818', 'ff9468'), fuge=('300808', 0.4)); stoff('glut', [(0, 'ff5a10'), (0.5, 'ffa030'), (1, 'fff0a0')], 1.1, stueck=0.1, kante=('fff8c0', 0.6), fuge=('a02000', 0.5), glut=('ff4a08', 'ffc850'), relief=0.5, tiefe=0.06)
stoff('dunkel', [(0, '1c100a'), (0.5, '342014'), (1, '50341f')], 1.6, stueck=0.1, relief=0.5, tiefe=0.03, fuge=('080402', 0.8)); stoff('ska', [(0, '0c1c5c'), (0.45, '1a3694'), (1, '2c56c4')], 1.4, stueck=0.1, kante=('b8ccff', 0.5), fuge=('02040e', 0.75), gravur=dict(bild=G_SKA, farbe='ffd878', tiefe=-0.6, deck=0.95)); stoff('auge', [(0, '0c1c5c'), (0.45, '1a3694'), (1, '2c56c4')], 1.4, stueck=0.1, kante=('b8ccff', 0.5), fuge=('02040e', 0.75), gravur=dict(bild=G_AUGE, farbe='ffd878', tiefe=-0.6, deck=0.95))
for n, f in (('tuerblau', ('123c70', '3c84bc')), ('tuergruen', ('10483c', '34987c')), ('tuerrot', ('70201c', 'bc5838'))): stoff(n, HOLZ, 1.6, stueck=0, relief=0.5, tiefe=0.03, gemaelde=dict(farbe=tuerblatt(n, *f)), fuge=('100804', 0.6), fugenweite=0.2)

# ---- Bauglieder
def lehmwand(a, art, b, l, z0, z1, mat, an=0.035, r=0.28, lage=None, vor=2, teil=0.8, wackel=0.03, zu=None):
    """Lehmbau mit weichen Ecken: vier geneigte Wände auf b × l; je zwei gegenüberliegende sind gleich gebaut"""
    L0 = lage or M.Identity(4); nz = max(2, round((z1 - z0) / teil)); s_ = a.r.random() * 50
    for k in range(4):
        e, t = (b, l) if k % 2 == 0 else (l, b); n = max(3, round((e - 2 * r) / teil)); C = [(-1, pi / 4), (-1, pi / 8), (-1, 0)] + [(0, -1 + 2 * i / n) for i in range(1, n)] + [(1, 0), (1, pi / 8), (1, pi / 4)]; P = []; G = []
        for j in range(nz + 1):
            z = z0 + (z1 - z0) * j / nz; ein = an * (z - z0); w, d = e / 2 - ein, t / 2 - ein; Z_ = []
            for sx, q in C: u = sx * (w - r + r * sin(q)) if sx else q * (w - r); o = 0 if sx or j in (0, nz) else wackel * noise.noise(V((u * 0.7 + s_, z * 0.7, k % 2 * 9))); Z_.append((u, -d + (r * (1 - cos(q)) if sx else 0) - o, z))
            P.append(Z_); G.append([(u + 60, z) for u, _, _ in Z_])
        with a.gleich((art, k % 2, round(b, 1), round(l, 1)), vor): gitter(a, P, G, mat, L0 @ M.Rotation(k * pi / 2, 4, 'Z'), zu)
def stufenzinne(b, h, n=3): P = []; [P.extend([(-b / 2 + b / 2 * i / n, h * i / n), (-b / 2 + b / 2 * i / n, h * (i + 1) / n)]) for i in range(n)]; P = P[1:]; return [(-b / 2, 0)] + [(x, z) for x, z in P] + [(-x, z) for x, z in P[::-1]] + [(b / 2, 0)]
def zinnen(a, p, q, z, mat, b=0.62, h=0.62, d=0.28, luecke=0.16, kappe=None, lage=None):
    """Reihe gestufter Zinnen von p nach q (x, y)"""
    p, q = V((*p, z)), V((*q, z)); v = q - p; l = v.length; n = max(1, round(l / (b + luecke))); w = math.atan2(v.y, v.x)
    for i in range(n):
        L = (lage or M.Identity(4)) @ M.Translation(p + v * ((i + .5) / n)) @ M.Rotation(w, 4, 'Z')
        with a.gleich(('zinne', mat, b, h), 5):
            a.platte(stufenzinne(b * 0.96, h)[::-1], -d / 2, d / 2, mat, L @ M.Rotation(pi / 2, 4, 'X'), fase=0.03, unten=True)
            if kappe: a.quader((b * 0.36, d + 0.06, 0.07), kappe, L @ T(0, 0, h), fase=0.02)
def bruestung(a, b, l, z, mat, h=0.55, d=0.28, zinne=True, kappe=None, lage=None, seiten=(0, 1, 2, 3)):
    L0 = lage or M.Identity(4)
    for k in seiten:
        e, t = (b, l) if k % 2 == 0 else (l, b); L = L0 @ M.Rotation(k * pi / 2, 4, 'Z'); a.quader((e, d, h), mat, L @ T(0, -t / 2 + d / 2, z), fase=0.05, rau=0.01)
        if zinne: zinnen(a, (-e / 2 + 0.1, -t / 2 + d / 2), (e / 2 - 0.1, -t / 2 + d / 2), z + h - 0.03, mat, kappe=kappe, lage=L)
def band(a, b, h, mat, L, k=1.0, uv=None):   # gemaltes oder glasiertes Band, Mitte unten im Ursprung; k = Bilder je Bandhöhe
    a.tafel(b, h, mat, L, uv=uv or (0, 0, max(1, round(b / h * k / 2)), 1))
def bandrund(a, art, r, z0, z1, mat, n=16, bilder=None, lage=None, vor=2):   # Band um einen Zylinder oder ein Achteck
    m = bilder or max(4, round(tau * r / (z1 - z0) / 2)); r0, r1 = r if isinstance(r, tuple) else (r, r)
    for i in range(n): W = (tau * i / n + pi / n, tau * (i + 1) / n + pi / n); gitter(a, [[(cos(w) * q, sin(w) * q, z) for w in W] for q, z in ((r0, z0), (r1, z1))], [[(m * (i + k) / n, v) for k in (0, 1)] for v in (0, 1)], mat, lage)
def kuppel(a, art, r, z, h, mat, n=16, bauch=0.06, rippen=None, lage=None, vor=3, nv=9, knauf='gold', kg=0.5, g=1.0):
    """Zwiebel- oder Rundkuppel aus Fliesen: bauch = Ausladung unten, rippen = (Stoff, Anzahl, Dicke); g = Bilder je Meter"""
    def R(t): return r * (cos(t * pi / 2) ** (0.86 + 0.4 * t)) * (1 + bauch * math.sin(min(1, t * 2.2) * pi)) if t < 0.999 else 0.02
    T_ = [((j / nv) ** 0.92) for j in range(nv + 1)]; hoch = lambda t: h * (math.sin(t * pi / 2) * 0.86 + 0.14 * t ** 3); S_ = [0]; [S_.append(S_[-1] + math.hypot(R(T_[j + 1]) - R(T_[j]), hoch(T_[j + 1]) - hoch(T_[j]))) for j in range(nv)]
    for i in range(n):
        W = [tau * (i + k / 2) / n for k in range(3)]; m = max(1, round(tau * r * g / n)) if tau * r * g / n > 0.7 else tau * r * g / n
        with a.gleich(('kuppel', art, r), vor): gitter(a, [[(cos(w) * R(t), sin(w) * R(t), z + hoch(t)) for w in W] for t in T_], [[(m * k / 2, s * g) for k in range(3)] for s in S_], mat, lage)
    if rippen:
        for i in range(rippen[1]):
            w = tau * i / rippen[1]
            with a.gleich(('kupprippe', art, r), 1): a.rohr([(cos(w) * (R(t) + 0.02), sin(w) * (R(t) + 0.02), z + hoch(t)) for t in T_[:-1]], [rippen[2] * (1 - 0.5 * t) for t in T_[:-1]], rippen[0], 5, lage)
    if knauf: spitze(a, z + h, kg, knauf, lage)
def tuch(a, P, G, mat, dick=0.03, lage=None, franse=None):
    """Tuch über ein Punktgitter, beidseitig; franse = Stoff der Troddeln an der ersten Reihe"""
    gitter(a, P, G, mat, lage); Q = [[tuple(V(p) - V((0, 0, dick))) for p in z][::-1] for z in P]; gitter(a, Q, [z[::-1] for z in G], mat, lage)
    if franse:
        for z in (P[0],):
            for p, q in zip(z, z[1:]):
                for t in (0.25, 0.75):
                    with a.gleich(('troddel', franse), 2): c = V(p).lerp(V(q), t); a.dreh([(0.0, -0.20), (0.035, -0.18), (0.02, -0.06), (0.03, -0.03), (0.0, 0.0)], franse, 5, (lage or M.Identity(4)) @ M.Translation(c))
def markise(a, b, t, L, mat, fall=0.5, durch=0.10, lappen=0.28, stangen='holz', hoch=None, franse='gold'):
    """Sonnensegel vor einer Wand: b breit, t weit nach vorn; Ursprung Oberkante an der Wand; hoch = Höhe über dem Boden für Stützen"""
    n = max(4, round(b / 0.45)); m = 5; F_ = lambda u, v: -fall * v - durch * math.sin(pi * v) * (1 - 0.35 * cos(tau * u * 2)); P = [[(-b / 2 + b * i / n, -t, F_(i / n, 1) - lappen * (0.75 + 0.25 * cos(tau * i)) if j < 0 else 0) for i in range(n + 1)] for j in (-1,)]
    P = [[(-b / 2 + b * i / n, -t - 0.02, F_(i / n, 1) - lappen * (1.0 if i % 2 else 0.62)) for i in range(n + 1)]] + [[(-b / 2 + b * i / n, -t * (1 - j / m), F_(i / n, 1 - j / m)) for i in range(n + 1)] for j in range(m + 1)]
    tuch(a, P, [[(b * i / n * 0.8, 0.1 * j) for i in range(n + 1)] for j in range(m + 2)], mat, 0.025, L)
    if hoch: [balken(a, L @ V((sx * (b / 2 - 0.05), -t + 0.02, -hoch)), L @ V((sx * (b / 2 - 0.05), -t + 0.02, -fall + 0.03)), (0.10, 0.10), stangen) for sx in (-1, 1)]; a.quader((b + 0.1, 0.08, 0.08), 'holzx', L @ T(0, -t + 0.02, -fall - 0.03), fase=0.02)
def vigas(a, b, z, L, n=7, r=0.09, vor=0.38):   # Palmstämme der Decke ragen aus der Wand
    for i in range(n): x = -b / 2 + b * (i + 0.5) / n; stamm(a, L @ V((x, 0.15, z)), L @ V((x, -vor * a.r.uniform(0.8, 1.15), z - 0.01)), r, 'holzy', 'hirn', 4, 7)
def spitz(w, h, k=None, n=7): k = k or h - w * 1.25; return spitzbogen(w, 0, k, h, n)
def hufeisen(w, h, n=12):   # Hufeisenbogen, leicht eingezogen
    r = w * 1.10; c = h - r; a0 = math.asin(min(1, w / r)); return [(-w, 0), (-w, c - math.sqrt(max(0, r * r - w * w)))] + [(r * cos(q), c + r * sin(q)) for q in (pi + 0.42 - (pi + 0.84) * i / n for i in range(n + 1))] + [(w, c - math.sqrt(max(0, r * r - w * w))), (w, 0)]
def pforte(a, b, h, L, blatt='tuerblau', rahmen='kalk', fliese='sternf', stufen=1, vor=1, br=0.42):
    """Haustür im Spitzbogen mit Fliesenrahmen; Ursprung Schwelle Mitte"""
    w = b / 2; bo = spitz(w, h)
    with a.gleich(('pforte', blatt, b, h, fliese), vor):
        a.tafel(b + 2 * br, h + br * 0.9, fliese, L @ T(0, -0.05, 0), uv=(0, 0, (b + 2 * br) * 1.0, (h + br * 0.9) * 1.0)); [a.quader((0.12, 0.16, h + br), rahmen, L @ T(sx * (w + br), -0.05, 0), fase=0.03) for sx in (-1, 1)]; a.quader((b + 2 * br + 0.24, 0.2, 0.14), rahmen, L @ T(0, -0.06, h + br * 0.9), fase=0.03)
        a.scheibe(bo, -0.075, blatt, L); a.leiste(bo, [(-0.02, -0.04), (-0.02, -0.18), (0.05, -0.21), (0.13, -0.17), (0.13, -0.04)], rahmen, lage=L); a.quader((0.05, 0.05, h * 0.93), 'holz', L @ T(0, -0.09, 0), fase=0.01)
        for z in (0.24, 0.52): a.quader((b * 0.92, 0.03, 0.06), 'messing', L @ T(0, -0.09, h * z), fase=0.01)
        for sx in (-1, 1): [a.kristall(0.045, 0.05, 'messing', L @ T(sx * w * q, -0.085, h * z, 0, pi / 2), 6) for q in (0.3, 0.62) for z in (0.12, 0.36, 0.64)]; a.dreh([(0.05, 0), (0.075, 0.02), (0.05, 0.04)], 'messing', 8, L @ T(sx * 0.12, -0.12, h * 0.44, 0, pi / 2))
    for i in range(stufen): a.quader((b + 1.0 + 0.4 * i, 0.5 + 0.36 * i, 0.16), 'sand', L @ T(0, -(0.5 + 0.36 * i) / 2 + 0.02, -0.16 * (i + 1)), fase=0.03, rau=0.015)
def lichtfenster(a, b, h, L, rahmen='kalk', bogen='spitz', bank=True, vor=2, fliese=None):   # Gitterfenster mit Licht dahinter
    w = b / 2; bo = spitz(w, h) if bogen == 'spitz' else rundbogen(w, 0, h - w, 8) if bogen == 'rund' else [(-w, 0), (-w, h), (w, h), (w, 0)]
    with a.gleich(('lfenster', b, h, bogen, rahmen, fliese), vor):
        a.scheibe(bo, -0.03, 'gitterw', L, uv=(-w, 0, w, 2 * b if h > 1.4 * b else 2 * b)); a.leiste(bo, [(-0.02, 0.0), (-0.02, -0.09), (0.05, -0.12), (0.11, -0.09), (0.11, 0.0)], rahmen, lage=L)
        if bank: a.quader((b + 0.36, 0.24, 0.10), rahmen, L @ T(0, -0.08, -0.10), fase=0.025)
        if fliese: a.tafel(b + 0.5, 0.34, fliese, L @ T(0, -0.045, h + 0.20), uv=(0, 0, 2, 1)); a.quader((b + 0.62, 0.12, 0.07), rahmen, L @ T(0, -0.04, h + 0.54), fase=0.02)
def mond(a, b, L, vor=2):   # Halbmondfenster aus Buntglas
    w = b / 2; bo = [(-w, 0)] + [(-w * cos(pi * i / 12), w * sin(pi * i / 12)) for i in range(1, 12)] + [(w, 0)]
    with a.gleich(('mond', b), vor): a.scheibe(bo, -0.03, 'mondglas', L, uv=(-w, 0, w, w)); a.leiste(bo, [(-0.02, 0.0), (-0.02, -0.08), (0.10, -0.08), (0.10, 0.0)], 'kalk', lage=L); a.quader((b + 0.24, 0.12, 0.09), 'kalk', L @ T(0, -0.04, -0.09), fase=0.02)
def erker(a, b, h, t, L, dach='schupt', vor=1):
    """Maschrabija: Holzerker mit leuchtendem Gitter; Ursprung Mitte unten an der Wand"""
    with a.gleich(('erker', b, h, dach), vor):
        for sx in (-1, 1):
            for q in (0.32, 1.0): x = sx * (b / 2 - 0.12) * q; a.platte([(0, 0), (-t * 0.9, 0), (-t * 0.55, -0.22), (-0.06, -0.62), (0, -0.62)][::-1], -0.07, 0.07, 'holz', L @ T(x, 0, -0.14, 0, pi / 2) @ M.Rotation(pi / 2, 4, 'Y'), fase=0.02, unten=True)
        a.quader((b + 0.14, t + 0.08, 0.16), 'holzx', L @ T(0, -t / 2, -0.16), fase=0.03); a.quader((b + 0.04, t, 0.05), 'dunkel', L @ T(0, -t / 2, h - 0.02), fase=0); n = max(2, round(b / 0.6)); bb = b / n
        for i in range(n): a.tafel(bb, h - 0.62, 'gitterw', L @ T(-b / 2 + bb * (i + .5), -t, 0.6), uv=(0, 0, 1, 1)); a.tafel(bb, 0.6, 'brett', L @ T(-b / 2 + bb * (i + .5), -t, 0), uv=(0, 0, bb, 0.6)); a.quader((bb * 0.66, 0.05, 0.34), 'tuerkis', L @ T(-b / 2 + bb * (i + .5), -t, 0.13), fase=0.02)
        for sx in (-1, 1): a.tafel(t, h - 0.62, 'gitterw', L @ T(sx * b / 2, -t / 2, 0.6, sx * pi / 2)); a.tafel(t, 0.6, 'brett', L @ T(sx * b / 2, -t / 2, 0, sx * pi / 2), uv=(0, 0, t, 0.6))
        [a.quader((0.09, 0.09, h), 'holz', L @ T(-b / 2 + bb * i, -t + (0.0 if 0 < i < n else 0.02), 0), fase=0.02) for i in range(n + 1)]; [a.quader((b + 0.12, 0.10, 0.09), 'holzx', L @ T(0, -t, z), fase=0.02) for z in (0.55, h - 0.08)]; [a.quader((0.10, t, 0.09), 'holzy', L @ T(sx * b / 2, -t / 2, z), fase=0.02) for sx in (-1, 1) for z in (0.55, h - 0.08)]
        k = t + 0.24; m = max(3, round((b + 0.5) / 0.5)); X = [-(b + 0.5) / 2 + (b + 0.5) * i / m for i in range(m + 1)]; gitter(a, [[(x, -k, h - 0.02) for x in X], [(x, -k, h + 0.05) for x in X], [(x, -k * 0.45, h + 0.30) for x in X], [(x, 0.02, h + 0.52) for x in X]], [[(x, v) for x in X] for v in (0, 0.05, 0.5, 1.0)], dach, L); gitter(a, [[(x, 0.0, h - 0.02) for x in X], [(x, -k, h - 0.02) for x in X]], [[(0, 0)] * (m + 1)] * 2, 'holzx', L); [a.platte([(0, 0), (-k, 0), (-k, 0.05), (-k * 0.45, 0.30), (0, 0.52)][::-1], -0.03, 0.03, 'holz', L @ T(sx * (b + 0.5) / 2, 0, h - 0.02, 0, pi / 2) @ M.Rotation(pi / 2, 4, 'Y'), fase=0, unten=True) for sx in (-1, 1)]
def topf(a, x, y, z=0, s=1.0, art=0, mat='ton', kraut=None):
    P = [[(0.16, 0), (0.30, 0.18), (0.34, 0.40), (0.24, 0.66), (0.13, 0.76), (0.15, 0.86), (0.19, 0.90), (0.12, 0.90)], [(0.20, 0), (0.27, 0.10), (0.33, 0.44), (0.38, 0.50), (0.38, 0.56), (0.31, 0.56), (0.28, 0.46), (0.0, 0.46)], [(0.10, 0), (0.20, 0.10), (0.22, 0.42), (0.16, 0.72), (0.09, 0.86), (0.13, 0.98), (0.08, 0.98)]][art]; L = T(x, y, z, a.r.random() * 6)
    with a.gleich(('topf', art, s, mat), 3):
        a.dreh([(r * s, q * s) for r, q in P], mat, 11, L)
        if art != 1: [a.rohr(kurve([(sx * P[3][0] * s, 0, P[3][1] * s), (sx * (P[3][0] + 0.14) * s, 0, (P[3][1] + 0.10) * s), (sx * P[5][0] * s, 0, P[5][1] * s)], 3), 0.025 * s, mat, 5, L) for sx in (-1, 1)]
    if kraut: busch(a, x, y, z + 0.44 * s, 0.42 * s, kraut)
def blatt(a, p, w, l, b, steil, mat='laub', L=None, biegen=1.0, n=4):
    """gebogenes Blatt mit Mittelrippe: w = Richtung, l = Länge, b = Breite"""
    P = []; e = V((cos(w), sin(w), 0)); s_ = V((-sin(w), cos(w), 0))
    for i in range(n + 1): t = i / n; h = steil * t - biegen * t * t; q = b / 2 * math.sin(pi * min(1, 0.12 + t * 0.92)) ** 0.8; m = V(p) + e * l * t * (1 - 0.18 * t) + V((0, 0, h * l)); P.append([tuple(m - s_ * q + V((0, 0, q * 0.5))), tuple(m), tuple(m + s_ * q + V((0, 0, q * 0.5)))])
    G = [[(0, 0)] * 3] * (n + 1); gitter(a, P, G, mat, L); gitter(a, [z[::-1] for z in P], G, mat, L)
def busch(a, x, y, z, s, art='laub'):
    for i in range(9): blatt(a, (x, y, z), a.r.random() * tau, s * a.r.uniform(0.8, 1.25), s * 0.34, a.r.uniform(0.8, 1.9), 'laub', None, a.r.uniform(0.8, 1.5), 3)
    if art == 'bluete': [a.kristall(0.05 * s / 0.4, 0.09 * s / 0.4, 'bluete', T(x + a.r.gauss(0, s * 0.4), y + a.r.gauss(0, s * 0.4), z + s * a.r.uniform(0.5, 0.95), 0, a.r.gauss(0, 0.6)), 5) for _ in range(8)]
def ranke(a, p, l, L=None, n=9, blume=True):   # hängende Ranke
    p = V(p); a.rohr([p + V((0.05 * sin(i * 1.7), -0.03 * i / n, -l * i / n)) for i in range(n + 1)], 0.018, 'laub', 4, L)
    for i in range(n * 2): q = p + V((a.r.gauss(0, 0.07), -0.05, -l * (i + 0.5) / (2 * n))); blatt(a, q, -pi / 2 + a.r.gauss(0, 0.9), 0.20, 0.13, 0.3, 'laub', L, 0.9, 2)
    if blume: [a.kristall(0.05, 0.08, 'bluete', (L or M.Identity(4)) @ T(p.x + a.r.gauss(0, 0.10), p.y - 0.10, p.z - l * a.r.random(), 0, 1.2), 5) for _ in range(max(2, round(l * 3)))]
def palme(a, x, y, z, h, s=1.0, neig=0.10):
    w = a.r.random() * tau; K = [V((x + cos(w) * neig * h * t * t, y + sin(w) * neig * h * t * t, z + h * t)) for t in (i / 8 for i in range(9))]; a.rohr(K, [0.20 * s * (1.25 - 0.5 * i / 8) for i in range(9)], 'holz', 8); [a.dreh([(0.21 * s * (1.2 - 0.5 * i / 13), 0), (0.255 * s * (1.2 - 0.5 * i / 13), 0.09), (0.19 * s * (1.2 - 0.5 * i / 13), 0.13)], 'hirn', 8, M.Translation(K[0].lerp(K[-1], 0) + V((cos(w) * neig * h * (i / 13) ** 2, sin(w) * neig * h * (i / 13) ** 2, h * i / 13)))) for i in range(13)]
    for i in range(13):
        with a.gleich(('wedel', s), 4): wedel(a, K[-1], tau * i / 13 + a.r.gauss(0, 0.08), 1.75 * s, 0.75 if i % 2 else 0.35, 1.25 if i % 2 else 1.3)
    [a.fels((0.26 * s, 0.26 * s, 0.42 * s), 'datteln', M.Translation(K[-1] + V((cos(q) * 0.26 * s, sin(q) * 0.26 * s, -0.48 * s))), fein=2, rau=0.4) for q in (0.4, 2.6, 4.5)]
def wedel(a, p, w, l, steil, biegen, n=12):   # Palmwedel: Rippe mit Fiederblättern
    e = V((cos(w), sin(w), 0)); s_ = V((-sin(w), cos(w), 0)); Q = [V(p) + e * l * t * (1 - 0.15 * t) + V((0, 0, l * (steil * t - biegen * t * t))) for t in (i / n for i in range(n + 1))]; a.rohr(Q, [0.035 * (1 - 0.7 * i / n) for i in range(n + 1)], 'laub', 4)
    for sx in (-1, 1): P = [[tuple(q + s_ * sx * 0.01) for q in Q], [tuple(q + s_ * sx * l * (0.24 if i % 2 else 0.11) * math.sin(pi * min(1, 0.14 + 0.88 * i / n)) ** 0.7 + e * l * (0.11 if i % 2 else 0.01) - V((0, 0, l * (0.09 if i % 2 else 0.025)))) for i, q in enumerate(Q)]]; P = P if sx < 0 else P[::-1]; G = [[(0, 0)] * (n + 1)] * 2; gitter(a, P, G, 'laub'); gitter(a, [z[::-1] for z in P], G, 'laub')
def ampel4(a, L, s=1.0, glas='lampe', kette=0.3):   # Messinglaterne mit Sternglas
    with a.gleich(('ampel4', s, glas), 1): a.rohr([(0, 0, 0), (0, 0, -kette)], 0.015, 'messing', 4, L); z = -kette; a.dreh([(0, z), (0.05 * s, z - 0.05 * s), (0.17 * s, z - 0.17 * s), (0.20 * s, z - 0.20 * s)], 'messing', 8, L); a.dreh([(0.17 * s, z - 0.20 * s), (0.22 * s, z - 0.36 * s), (0.15 * s, z - 0.54 * s), (0.06 * s, z - 0.60 * s)], glas, 8, L); [a.rohr([(cos(w) * 0.185 * s, sin(w) * 0.185 * s, z - 0.19 * s), (cos(w) * 0.235 * s, sin(w) * 0.235 * s, z - 0.36 * s), (cos(w) * 0.165 * s, sin(w) * 0.165 * s, z - 0.54 * s)], 0.014 * s, 'messing', 4, L) for w in (tau * i / 8 for i in range(8))]; a.dreh([(0, z - 0.76 * s), (0.05 * s, z - 0.68 * s), (0.03 * s, z - 0.64 * s), (0.10 * s, z - 0.58 * s), (0.17 * s, z - 0.53 * s)], 'messing', 8, L)
def wandampel(a, L, s=1.0, glas='lampe'): a.rohr(kurve([(0, 0, 0.0), (0, -0.30 * s, 0.20 * s), (0, -0.50 * s, 0.10 * s)], 3), 0.022 * s, 'messing', 5, L); ampel4(a, L @ T(0, -0.50 * s, 0.10 * s), s, glas, 0.08)
def korb(a, x, y, z, mat, s=1.0):   # Korb mit Gewürzkegel oder Datteln
    with a.gleich(('korb', s), 3): a.dreh([(0.24 * s, 0), (0.33 * s, 0.24 * s), (0.36 * s, 0.26 * s), (0.36 * s, 0.31 * s), (0.31 * s, 0.31 * s), (0.30 * s, 0.24 * s)], 'korb', 11, T(x, y, z))
    a.dreh([(0.31 * s, 0.25 * s), (0.20 * s, 0.42 * s), (0.05 * s, 0.58 * s), (0, 0.60 * s)], mat, 10, T(x, y, z))
def teppich(a, b, h, L, mat, durch=0.05, n=6):   # hängender oder liegender Teppich, Ursprung Oberkante Mitte
    P = [[(-b / 2 + b * i / 4, -0.03 - durch * math.sin(pi * i / 4) * math.sin(j / n * 3), -h * (1 - j / n)) for i in range(5)] for j in range(n + 1)]; G = [[(i / 4, j / n) for i in range(5)] for j in range(n + 1)]; gitter(a, P, G, mat, L); gitter(a, [z[::-1] for z in P], [z[::-1] for z in G], mat, L); [a.quader((b / 9 * 0.5, 0.015, 0.12), 'stoffhell', L @ T(-b / 2 + b * (i + .5) / 9, -0.03, -h - 0.11), fase=0) for i in range(9)]
def kissen(a, x, y, z, s, mat, w=0): a.quader((0.62 * s, 0.62 * s, 0.22 * s), mat, T(x, y, z, w), fase=0.09 * s, seg=2)
def leiter(a, p, q, b=0.5, mat='holz'):
    p, q = V(p), V(q); s_ = V((q - p).cross(V((0, 0, 1)))).normalized() * b / 2; [balken(a, p + s_ * k, q + s_ * k, (0.07, 0.07), mat) for k in (-1, 1)]; n = round((q - p).length / 0.32); [balken(a, p.lerp(q, i / n) - s_, p.lerp(q, i / n) + s_, (0.05, 0.05), mat) for i in range(1, n)]

# ---- Häuser
def umband(a, b, l, z, h, mat, aus=0.03, k=1.0, leiste=None):   # Fliesenband um ein Haus, mit Leisten oben und unten
    for q in range(4):
        e, t = (b, l) if q % 2 == 0 else (l, b); L = T(0, 0, z, q * pi / 2) @ T(0, -t / 2 - aus, 0)
        with a.gleich(('umband', mat, q % 2, round(e, 1)), 1): a.tafel(e + 2 * aus, h, mat, L, uv=(0, 0, max(1, round(e / h * k / 2)), 1) if mat in ('lotus', 'lotusr', 'kehle', 'sockelbild') else (0, 0, e, h))
        if leiste: [a.quader((e + 0.16, 0.12, 0.09), leiste, L @ T(0, 0.0, y), fase=0.025) for y in (-0.07, h - 0.01)]
def flachdach(a, b, l, z): a.quader((b - 0.1, l - 0.1, 0.12), 'lehm', T(0, 0, z - 0.05), fase=0)
def haus_a():   # Haus des Teppichhändlers: Dachterrasse mit Sonnensegel, Erker über der Tür, Außentreppe
    a = Bau('B4_HausA', 31, fern=1); b, l = 7.2, 6.2; z1, z2 = 3.35, 6.4; lehmwand(a, 'aw', b, l, 0, z1, 'lehm', an=0.02); flachdach(a, b - 0.1, l - 0.1, z1); umband(a, b - 0.14, l - 0.14, 2.92, 0.30, 'lotusr', 0.0, leiste='kalk')
    bo, lo, xo = 4.3, 5.7, -1.32; Lo = T(xo, 0.12, 0); lehmwand(a, 'ao', bo, lo, z1, z2, 'kalkputz', an=0.015, lage=Lo); a.quader((bo - 0.2, lo - 0.2, 0.1), 'lehm', T(xo, 0.12, z2 - 0.04), fase=0); bruestung(a, bo - 0.05, lo - 0.05, z2 - 0.02, 'kalkputz', 0.42, 0.26, kappe='tuerkis', lage=Lo); vigas(a, bo - 0.4, z2 - 0.42, T(xo, 0.12 - lo / 2 + 0.05, 0), 7); vigas(a, bo - 0.4, z2 - 0.42, T(xo, 0.12 + lo / 2 - 0.05, 0, pi), 7)
    # Terrasse rechts: Brüstung, Pergola mit Tuch, Kissen, Kräuter
    a.quader((b / 2 - 0.85, 0.26, 0.62), 'lehm', T(2.23, -l / 2 + 0.2, z1 - 0.02), fase=0.05); a.quader((0.26, l - 2.3, 0.62), 'lehm', T(b / 2 - 0.2, -0.95, z1 - 0.02), fase=0.05); a.quader((b / 2 - 0.85, 0.26, 0.62), 'lehm', T(2.23, l / 2 - 0.2, z1 - 0.02), fase=0.05); zinnen(a, (0.95, -l / 2 + 0.2), (b / 2 - 0.1, -l / 2 + 0.2), z1 + 0.57, 'lehm', kappe='tuerkis')
    for x, y in ((3.25, -2.75), (3.25, 1.35), (1.0, -2.75), (1.0, 1.35)): balken(a, (x, y, z1), (x, y, z1 + (2.35 if x > 2 else 2.75)), (0.12, 0.12), 'holz')
    [balken(a, (0.85, y, z1 + 2.80), (3.5, y, z1 + 2.36), (0.10, 0.12), 'holzx') for y in (-2.75, 1.35)]; n = 6; P = [[(0.9 + 2.55 * j / 3, -2.95 + 4.5 * i / n, z1 + 2.86 - 0.44 * j / 3 - 0.22 * math.sin(pi * i / n) * (0.6 + 0.4 * math.sin(pi * j / 3))) for i in range(n + 1)] for j in range(4)][::-1]; tuch(a, P, [[(i * 0.6, j * 0.85) for i in range(n + 1)] for j in range(4)], 'markr', franse='gold')
    teppich(a, 1.5, 2.1, T(2.1, -0.7, z1 + 0.09) @ M.Rotation(-pi / 2, 4, 'X') @ T(0, 0, 1.05), 'teppb', 0.0); [kissen(a, x, y, z1 + 0.10, 1.0, m, w) for x, y, m, w in ((1.45, -1.5, 'stoffrot', 0.3), (2.8, -1.45, 'stoffblau', -0.2), (2.75, 0.1, 'stoffgelb', 0.5), (1.5, 0.2, 'stofflila', 0.1))]; topf(a, 3.15, -2.45, z1 + 0.05, 0.7, 1, 'ton', 'bluete'); topf(a, 1.1, 2.1, z1 + 0.05, 0.8, 0)
    # Vorderseite: Tür mit Fliesenrahmen, Erker, Schaufenster mit Markise, Teppiche
    F_ = T(0, -l / 2 + 0.03, 0); pforte(a, 1.25, 2.25, F_ @ T(-1.35, 0, 0.18), 'tuerblau', 'kalk', 'sternf'); erker(a, 1.9, 2.05, 0.85, T(-1.35, 0.12 - lo / 2 + 0.05, 3.95), 'schupt'); [lichtfenster(a, 0.6, 1.25, T(xo + x, 0.12 - lo / 2 + 0.05, 4.25), fliese=None) for x in (-1.62, 1.62)]
    a.quader((2.3, 0.10, 1.5), 'dunkel', F_ @ T(1.95, 0.02, 0.9), fase=0); a.leiste([(0.8, 0.9), (0.8, 2.4), (3.1, 2.4), (3.1, 0.9)], [(-0.02, 0.02), (-0.02, -0.12), (0.12, -0.12), (0.12, 0.02)], 'kalk', lage=F_); a.quader((2.7, 0.62, 0.12), 'holzx', F_ @ T(1.95, -0.28, 0.80), fase=0.03); [a.quader((0.14, 0.5, 0.8), 'holz', F_ @ T(1.95 + sx * 1.1, -0.22, 0), fase=0.03) for sx in (-1, 1)]
    for i, (x, m) in enumerate(((1.15, 'stoffrot'), (1.42, 'stoffblau'), (1.69, 'stoffgelb'), (1.28, 'stofflila'), (1.55, 'stoffgruen'))): a.dreh([(0, 0), (0.13, 0.0), (0.13, 0.5), (0, 0.5)], m, 9, F_ @ T(x, -0.02, 1.05 + (0.24 if i > 2 else 0), 0, pi / 2)); a.dreh([(0, 0.501), (0.13, 0.5)], 'stoffhell', 9, F_ @ T(x, -0.02, 1.05 + (0.24 if i > 2 else 0), 0, pi / 2))
    teppich(a, 0.82, 1.25, F_ @ T(2.55, -0.06, 2.30), 'teppc'); markise(a, 2.9, 1.5, F_ @ T(1.95, 0.0, 2.72), 'markr', 0.42, hoch=2.72); teppich(a, 1.15, 1.75, T(-3.0, -l / 2 - 0.02, 2.62), 'teppa'); teppich(a, 1.05, 1.6, T(b / 2 + 0.01, -1.9, 2.9, pi / 2), 'teppb'); teppich(a, 1.05, 1.5, T(b / 2 + 0.01, -0.5, 2.9, pi / 2), 'teppc'); a.quader((0.1, 3.1, 0.1), 'holzy', T(b / 2 + 0.03, -1.2, 2.92), fase=0.02)
    wandampel(a, F_ @ T(-2.25, 0, 2.15), 0.95); wandampel(a, F_ @ T(-0.42, 0, 2.15), 0.95); [topf(a, x, y, 0, s, k) for x, y, s, k in ((-3.35, -3.6, 1.0, 0), (-2.65, -3.55, 0.7, 2), (3.75, -3.5, 0.9, 0))]; topf(a, 0.15, -3.55, 0, 0.9, 1, 'ton', 'laub')
    # Rückseite: Treppe zur Terrasse, Fenster; Seite: Gitterfenster
    for i in range(12): a.quader((0.30, 1.15, 0.28 * (i + 1)), 'lehm', T(-0.75 + 0.30 * i, l / 2 + 0.55, 0), fase=0.03)
    a.quader((0.5, 1.15, z1), 'lehm', T(3.05, l / 2 + 0.55, 0), fase=0.04); [lichtfenster(a, 0.75, 1.3, T(xo + x, 0.12 + lo / 2 - 0.05, 4.2, pi)) for x in (-1.1, 1.1)]; [lichtfenster(a, 0.75, 1.3, T(xo - bo / 2 + 0.05, y, 4.2, -pi / 2), fliese='lotus') for y in (-1.5, 1.6)]; lichtfenster(a, 0.7, 1.1, T(-b / 2 + 0.04, 0.8, 1.35, -pi / 2)); lichtfenster(a, 0.7, 1.1, T(b / 2 - 0.04, 1.6, 1.35, pi / 2)); [ranke(a, (x, -l / 2 + 0.02, z1 + 0.5), q) for x, q in ((3.2, 1.0), (2.85, 0.7), (0.95, 0.8))]
    return a
def haus_b():   # Haus mit Fliesenkuppel und Windfang, davor eine Bogennische
    a = Bau('B4_HausB', 32, fern=1); b = 6.4; z1 = 4.3; lehmwand(a, 'bw', b, b, 0, z1, 'kalkputz', an=0.02); flachdach(a, b, b, z1); umband(a, b - 0.17, b - 0.17, 3.78, 0.34, 'lotus', 0.0, leiste='sand'); bruestung(a, b - 0.1, b - 0.1, z1 - 0.03, 'kalkputz', 0.40, 0.26, kappe='tuerkis')
    r = 2.35; mantel(a, 'btrommel', r, z1, z1 + 1.15, 'kalk', 8, 1.2, 1, 1, vor=2, w0=pi / 8); bandrund(a, 'btb', r + 0.03, z1 + 0.62, z1 + 1.0, 'sternb', 8, 16); ringprofil(a, 'bges', [(r - 0.02, z1 + 1.0), (r + 0.16, z1 + 1.05), (r + 0.16, z1 + 1.18), (r - 0.1, z1 + 1.24)], 'sand', 24); kuppel(a, 'bkup', r + 0.02, z1 + 1.2, 2.75, 'schupt', 24, 0.07, ('gold', 8, 0.05), kg=0.55)
    # Windfang: Turm mit Schlitzen, die den Höhlenwind einfangen
    x, y = 2.15, 2.0; zt = 9.3; L = T(x, y, 0); lehmwand(a, 'bt', 2.0, 2.0, z1 - 0.1, zt, 'lehm', an=0.012, r=0.12, lage=L); s_ = 1.86
    for k in range(4):
        Q = L @ M.Rotation(k * pi / 2, 4, 'Z') @ T(0, -s_ / 2 - 0.0, 0)
        with a.gleich('windf', 2): a.quader((1.4, 0.08, 1.75), 'dunkel', Q @ T(0, 0.02, 6.85), fase=0); [a.quader((0.10, 0.20, 1.75), 'kalkputz', Q @ T(-0.7 + 0.35 * i, 0, 6.85), fase=0.02) for i in range(5)]; [a.quader((1.6, 0.24, 0.12), 'kalkputz', Q @ T(0, 0, z), fase=0.03) for z in (6.75, 8.58)]; a.tafel(1.5, 0.38, 'sternf', Q @ T(0, -0.06, 8.75), uv=(0, 0, 1.5, 0.38)); vigas(a, 1.5, 6.3, Q, 3, 0.06, 0.5)
    a.quader((2.2, 2.2, 0.16), 'sand', T(x, y, zt - 0.04), fase=0.05); bruestung(a, 2.1, 2.1, zt + 0.1, 'lehm', 0.14, 0.24, lage=L)
    # Bogennische mit Tür
    F_ = T(0, -b / 2, 0); bo = spitz(1.35, 3.5, 2.0); a.quader((3.9, 0.7, 4.7), 'kalkputz', F_ @ T(0, 0.12, 0), fase=0.06); a.tafel(3.6, 4.4, 'sternf', F_ @ T(0, -0.24, 0.12), uv=(0, 0, 3.6, 4.4)); a.leiste([(-1.8, 0.1), (-1.8, 4.5), (1.8, 4.5), (1.8, 0.1)], [(-0.10, -0.2), (-0.10, -0.32), (0.10, -0.32), (0.10, -0.2)], 'kalk', lage=F_); a.scheibe(bo, -0.27, 'sternk', F_, uv=(0, 0, 1, 1)); a.leiste(bo, [(-0.02, -0.2), (-0.02, -0.40), (0.06, -0.46), (0.18, -0.40), (0.18, -0.2)], 'gold', lage=F_); a.quader((0.8, 0.3, 0.55), 'ska', F_ @ T(0, -0.15, 3.72), fase=0.03, grav=dict(b=0.55, h=0.55, z=0)); zinnen(a, (-1.9, -b / 2 + 0.1), (1.9, -b / 2 + 0.1), 4.66, 'kalkputz', kappe='tuerkis')
    pforte(a, 1.25, 2.3, F_ @ T(0, -0.24, 0.2), 'tuergruen', 'kalk', 'sternb', 2, br=0.3); mond(a, 1.5, F_ @ T(0, -0.29, 2.75)); [wandampel(a, F_ @ T(sx * 2.25, 0.0, 2.3), 1.0, 'lampet') for sx in (-1, 1)]
    for sx in (-1, 1): lichtfenster(a, 0.62, 1.3, F_ @ T(sx * 2.62, 0.04, 1.2), fliese=None); a.quader((0.9, 0.5, 0.42), 'kalkputz', F_ @ T(sx * 2.65, -0.25, 0), fase=0.06)
    for sx in (-1, 1): Q = T(sx * (b / 2 - 0.04), 0, 0, sx * pi / 2); [lichtfenster(a, 0.8, 1.5, Q @ T(q, 0, 1.3), fliese='lotusr') for q in (-1.6, 1.6)]
    [lichtfenster(a, 0.8, 1.5, T(q, b / 2 - 0.04, 1.3, pi), fliese='lotusr') for q in (-1.6, 1.6)]; topf(a, -2.8, -3.95, 0, 1.0, 1, 'ton', 'bluete'); topf(a, 2.9, -3.95, 0, 0.9, 1, 'tuerkis', 'laub'); topf(a, 3.5, -3.3, 0, 0.8, 0); topf(a, -2.5, -2.5, z1 + 0.05, 0.8, 1, 'ton', 'laub'); topf(a, 2.45, -2.4, z1 + 0.05, 0.8, 1, 'ton', 'bluete'); [ranke(a, (x, -b / 2 + 0.03, z1 + 0.32), q) for x, q in ((-2.5, 1.0), (-2.9, 0.6), (2.6, 0.7))]; palme(a, -2.55, 2.3, z1, 2.6, 0.85); a.quader((1.2, 1.2, 0.4), 'lehm', T(-2.5, 2.3, z1), fase=0.05); return a
def ohneeinzug(bo): i, j = min(range(len(bo)), key=lambda k: bo[k][0]), max(range(len(bo)), key=lambda k: bo[k][0]); return [(bo[i][0], bo[0][1])] + bo[i:j + 1] + [(bo[j][0], bo[-1][1])]   # Wandöffnung zum Hufeisenbogen: unten gerade
def bogengang(a, art, b, n, h, y, L, mat, tief=0.42, bogen=None, saeule='sand', fries=None, hoch=0.7):
    """Bogenreihe: n Bögen auf Säulen, Breite b, Kämpferhöhe über h; beidseitig, Laibung innen"""
    bb = b / n; w = bb / 2 - 0.24; bo = (bogen or hufeisen)(w, h)
    for i in range(n):
        Q = L @ T(-b / 2 + bb * (i + .5), y, 0)
        with a.gleich((art, 'bogen'), 2): a.wandloch(ohneeinzug(bo), -bb / 2, bb / 2, 0, h + hoch, 0, mat, Q); a.wandloch(ohneeinzug(bo), -bb / 2, bb / 2, 0, h + hoch, 0, mat, Q @ T(0, tief, 0, pi)); a.leiste(bo, [(-0.01, 0.0), (0.04, 0.0), (0.04, tief), (-0.01, tief)], mat, lage=Q); a.leiste(bo[1:-1], [(0.02, 0.02), (0.02, -0.07), (0.15, -0.07), (0.15, 0.02)], 'tuerkis', lage=Q)
    for i in range(n + 1):
        Q = L @ T(-b / 2 + bb * i, y - 0.05, 0)
        with a.gleich((art, 'saeule'), 2): a.quader((0.52, 0.30, 0.28), 'kalk', Q, fase=0.04); a.dreh([(0.17, 0.28), (0.20, 0.34), (0.15, 0.42), (0.135, h * 0.5), (0.13, h - 1.25), (0.17, h - 1.2), (0.22, h - 1.02), (0.24, h - 1.0)], saeule, 12, Q); a.quader((0.5, 0.32, 0.12), 'kalk', Q @ T(0, 0, h - 1.0), fase=0.03)
    a.quader((b + 0.3, tief + 0.16, 0.14), 'kalk', L @ T(0, y + tief / 2, h + hoch), fase=0.04)
    if fries: a.tafel(b, 0.36, fries, L @ T(0, y - 0.025, h + hoch - 0.40), uv=(0, 0, round(b / 0.72), 1))
def haus_c():   # Töpferei und Backstube: Bogengang, Brennofen, zurückgesetztes Obergeschoss
    a = Bau('B4_HausC', 33, fern=1); b, l = 8.4, 5.6; z1 = 3.3; yi = -l / 2 + 1.9; a.quader((b, l, 0.18), 'sand', T(0, 0, 0), fase=0.04); Li = T(0, (l / 2 + yi) / 2, 0); lehmwand(a, 'cw', b, l / 2 - yi, 0, z1, 'lehm', an=0.01, lage=Li); bogengang(a, 'cb', b - 0.3, 3, 2.5, -l / 2, M.Identity(4), 'lehm', fries='lotusr')
    for sx in (-1, 1): Q = T(sx * (b / 2 - 0.12), (yi - l / 2) / 2 + 0.1, 0, sx * pi / 2); bo = hufeisen(0.52, 2.2); [a.wandloch(ohneeinzug(bo), -0.98, 0.98, 0, z1, 0, 'lehm', Q @ T(0, 0 if k else 0.3, 0, 0 if k else pi)) for k in (0, 1)]; a.leiste(bo, [(-0.01, 0.0), (0.04, 0.0), (0.04, 0.3), (-0.01, 0.3)], 'lehm', lage=Q)
    a.quader((b, l, 0.24), 'lehm', T(0, 0, z1 - 0.08), fase=0.05); vigas(a, b - 0.4, z1 - 0.28, T(0, -l / 2 + 0.06, 0), 11, 0.08, 0.42); bruestung(a, b - 0.02, l - 0.02, z1 + 0.12, 'lehm', 0.36, 0.26, kappe='gold')
    zo = z1 + 2.8; Lo = T(-1.7, 0.75, 0); lehmwand(a, 'co', 4.4, 3.6, z1 + 0.1, zo, 'terra', an=0.02, lage=Lo); a.quader((4.3, 3.5, 0.1), 'lehm', T(-1.7, 0.75, zo - 0.04), fase=0); bruestung(a, 4.3, 3.5, zo - 0.02, 'terra', 0.34, 0.24, kappe='gold', lage=Lo); vigas(a, 4.0, zo - 0.36, T(-1.7, 0.75 - 1.75, 0), 6)
    [lichtfenster(a, 0.72, 1.35, T(-1.7 + x, 0.75 - 1.76, z1 + 0.75), fliese='lotus') for x in (-1.3, 1.3)]; pforte(a, 0.95, 1.95, T(-1.7, 0.75 - 1.77, z1 + 0.18), 'tuerrot', 'kalk', 'sternk', 0, br=0.2); lichtfenster(a, 0.72, 1.35, T(-1.7, 0.75 + 1.76, z1 + 0.75, pi)); markise(a, 3.9, 1.5, T(-1.7, 0.75 - 1.74, zo - 0.45), 'markb', 0.35, hoch=2.3)
    # Brennofen mit Kuppel und Schlot auf dem Dach rechts
    x, y = 2.55, 1.1; a.dreh([(1.35, z1 + 0.1), (1.30, z1 + 0.9), (1.05, z1 + 1.55), (0.6, z1 + 1.95), (0.36, z1 + 2.05)], 'lehmq', 18, T(x, y, 0), rau=0.03); a.dreh([(0.38, z1 + 1.95), (0.30, z1 + 2.7), (0.36, z1 + 2.75), (0.36, z1 + 2.95), (0.24, z1 + 2.95), (0.22, z1 + 2.6)], 'lehm', 12, T(x, y, 0)); bo = rundbogen(0.42, 0, 0.35, 10); Q = T(x, y - 1.29, z1 + 0.25); a.scheibe(bo, -0.04, 'glut', Q); a.leiste(bo, [(-0.02, 0.1), (-0.02, -0.10), (0.16, -0.10), (0.16, 0.1)], 'terra', lage=Q)
    # Laden im Bogengang: Türe, Regale mit Krügen, Brote
    pforte(a, 1.1, 2.15, T(0, yi + 0.02, 0.18), 'tuerrot', 'kalk', 'sternk', 0, br=0.3)
    for sx in (-1, 1):
        [a.quader((2.1, 0.42, 0.07), 'holzx', T(sx * 2.7, yi - 0.2, z), fase=0.015) for z in (0.55, 1.25, 1.95)]; [a.quader((0.09, 0.42, 2.3), 'holz', T(sx * 2.7 + q * 1.05, yi - 0.2, 0.18), fase=0.02) for q in (-1, 1)]
        for z in (0.62, 1.32, 2.02): [topf(a, sx * 2.7 - 0.72 + 0.48 * i, yi - 0.2, z, 0.52 if z < 1.9 else 0.42, (i + round(z * 3)) % 3, ('ton', 'tuerkis', 'ton', 'lapis')[(i * 2 + round(z * 2)) % 4]) for i in range(4)]
    a.quader((1.9, 0.7, 0.8), 'lehm', T(2.75, -l / 2 - 0.15, 0.1), fase=0.05); a.quader((2.05, 0.85, 0.08), 'holzx', T(2.75, -l / 2 - 0.15, 0.9), fase=0.02); [a.fels((0.34, 0.24, 0.17), 'datteln', T(2.1 + 0.32 * (i % 5), -l / 2 - 0.35 + 0.28 * (i // 5), 0.97, a.r.random()), fein=2, rau=0.1, schnitte=0) for i in range(9)]; [ampel4(a, T(x, -l / 2 + 0.95, z1 - 0.1), 1.0, g, 0.35) for x, g in ((-2.7, 'lampe'), (0, 'lampet'), (2.7, 'lampe'))]
    [topf(a, x, y, 0, s, k, m) for x, y, s, k, m in ((-3.7, -3.6, 1.25, 0, 'ton'), (-3.0, -3.75, 0.9, 2, 'tuerkis'), (-2.45, -3.5, 1.0, 0, 'ton'), (4.45, -2.0, 1.2, 0, 'ton'), (4.5, -1.2, 0.9, 2, 'lapis'))]; [lichtfenster(a, 0.75, 1.3, T(q, l / 2 + 0.0, 1.2, pi)) for q in (-2.4, 0, 2.4)]; topf(a, 3.6, -2.2, z1 + 0.16, 0.8, 1, 'ton', 'bluete'); [ranke(a, (x, -l / 2 - 0.06, z1 + 0.42), q) for x, q in ((3.7, 1.1), (3.35, 0.7), (-3.9, 0.9))]; return a
def haus_d():   # Turmhaus: vier Geschosse aus Stampflehm mit Kalkornamenten und Buntglas
    a = Bau('B4_HausD', 34, fern=1); b, l = 5.6, 5.2; H_ = [0, 3.4, 6.3, 9.1]; an = 0.022; g = lambda z: (b - 2 * an * z, l - 2 * an * z); a.quader((b + 0.3, l + 0.3, 0.5), 'sand', T(0, 0, 0), fase=0.06)
    for i, z in enumerate(H_): z1 = (H_ + [11.6])[i + 1]; q = g(z); lehmwand(a, 'dw%d' % i, q[0], q[1], z, z1, 'lehmq' if i == 0 else 'terra' if i < 3 else 'kalkputz', an=an, r=0.2)
    for z in H_[1:]: q = g(z); a.quader((q[0] + 0.14, q[1] + 0.14, 0.16), 'kalkputz', T(0, 0, z - 0.08), fase=0.04); umband(a, q[0], q[1], z + 0.10, 0.34, 'sternk' if z < 9 else 'lotus', 0.02)
    q = g(11.6); a.quader((q[0] + 0.1, q[1] + 0.1, 0.14), 'kalkputz', T(0, 0, 11.52), fase=0.04); bruestung(a, q[0] + 0.05, q[1] + 0.05, 11.6, 'kalkputz', 0.36, 0.24, kappe='gold')
    for i, z in enumerate(H_[1:]):
        q = g(z + 1.2)
        for k in range(4):
            e, t = (q[0], q[1]) if k % 2 == 0 else (q[1], q[0]); Q = T(0, 0, z, k * pi / 2) @ T(0, -t / 2 + 0.02, 0)
            for x in (-1.25, 1.25) if i != 1 or k else (-1.75, 1.75): lichtfenster(a, 0.72, 1.0, Q @ T(x, 0, 0.62), 'kalk', 'eck', vor=3); mond(a, 0.86, Q @ T(x, 0, 1.78), 3)
            if k != 0 or i == 2: a.tafel(0.7, 0.7, 'sternb', Q @ T(0, -0.03, 1.0) @ T(0, 0, 0.35, 0, 0, pi / 4) @ T(0, 0, -0.35), uv=(0, 0, 1, 1))
    F_ = T(0, -l / 2 + 0.03, 0); pforte(a, 1.3, 2.3, F_ @ T(0, 0, 0.5), 'tuerblau', 'kalk', 'sternf', 3); q = g(7.4); erker(a, 1.8, 1.95, 0.8, T(0, -q[1] / 2 + 0.03, 6.95), 'schupb'); [wandampel(a, F_ @ T(sx * 1.35, 0, 2.5), 1.0) for sx in (-1, 1)]; [lichtfenster(a, 0.42, 0.8, F_ @ T(sx * 2.05, 0.02, 1.5)) for sx in (-1, 1)]
    # Dachpavillon mit blauer Kuppel, Flaschenzug, Teppich, Ranken
    for w in (tau * i / 8 + pi / 8 for i in range(8)): a.rohr([(1.35 * cos(w), 1.35 * sin(w) + 0.3, 11.6), (1.35 * cos(w), 1.35 * sin(w) + 0.3, 13.3)], 0.09, 'kalk', 7)
    ringprofil(a, 'dring', [(1.2, 13.2), (1.5, 13.25), (1.5, 13.45), (1.2, 13.5)], 'kalk', 16, T(0, 0.3, 0)); kuppel(a, 'dkup', 1.46, 13.45, 1.5, 'schupb', 16, 0.05, ('gold', 8, 0.035), T(0, 0.3, 0), kg=0.4); ampel4(a, T(0, 0.3, 13.4), 1.1, 'lampe', 0.3); q = g(10); balken(a, (2.0, -1.4, 10.9), (4.0, -1.4, 10.9), (0.16, 0.16), 'holzx'); a.rohr([(3.8, -1.4, 10.85), (3.8, -1.4, 5.2)], 0.022, 'korb', 5); korb(a, 3.8, -1.4, 4.75, 'datteln', 1.0); teppich(a, 1.1, 2.0, T(-q[0] / 2 - 0.02, 0.0, 8.9, -pi / 2), 'teppa'); [ranke(a, (x, -g(11)[1] / 2 - 0.02, 11.75), q_) for x, q_ in ((1.9, 1.2), (1.6, 0.8), (-2.0, 0.9))]
    [topf(a, x, y, 0, s, k) for x, y, s, k in ((2.4, -3.2, 1.0, 0), (3.1, -2.7, 0.8, 2))]; topf(a, -2.3, -3.2, 0, 1.0, 1, 'ton', 'bluete'); return a

# ---- Markt
def auslage(a, x, y, w, art, z=0.0, b=2.0):   # Verkaufstisch, schaut nach -y
    L = T(x, y, z, w); a.quader((b, 0.9, 0.62), 'brett', L, fase=0.03); [a.quader((0.09, 0.96, 0.7), 'holz', L @ T(sx * b / 2, 0, 0), fase=0.02) for sx in (-1, 1)]; a.quader((b + 0.1, 1.0, 0.06), 'holzx', L @ T(0, 0, 0.62), fase=0.015); tuch(a, [[(-b / 2 - 0.02 + (b + 0.04) * i / 6, -0.52 - (0.03 if j == 0 else 0), 0.70 - (0.42 + 0.06 * (i % 2)) * (1 - j)) for i in range(7)] for j in (0, 1)], [[(i * 0.3, j * 0.4) for i in range(7)] for j in (0, 1)], ('markr', 'markb', 'marko')[len(art) % 3], 0.015, L)
    P = lambda u, v, h=0.68: tuple(L @ V((u, v, h)))
    if art == 'gewuerz': [korb(a, *P(-b / 2 + 0.36 + (b - 0.72) * i / 3, v), ('gewrot', 'gewgelb', 'gewgruen', 'datteln')[(i + k * 2) % 4], 0.78) for i in range(4) for k, v in enumerate((-0.22, 0.24))]
    if art == 'obst': [korb(a, *P(-b / 2 + 0.45 + (b - 0.9) * i / 2, 0.12), 'datteln', 1.0) for i in range(3)]; [a.fels((0.26, 0.26, 0.24), 'stoffgruen' if i % 2 else 'stoffgelb', T(*P(-0.8 + 0.27 * i, -0.33)), fein=2, rau=0.05, schnitte=0) for i in range(7)]
    if art == 'krug': [topf(a, *P(-b / 2 + 0.28 + (b - 0.56) * i / 4, -0.18 + 0.4 * (i % 2)), 0.62, i % 3, ('tuerkis', 'ton', 'lapis')[i % 3]) for i in range(5)]
    if art == 'stoffe':
        for i in range(8): a.dreh([(0, -0.36), (0.12, -0.36), (0.12, 0.36), (0, 0.36)], ('stoffrot', 'stoffblau', 'stoffgelb', 'stofflila', 'stoffgruen', 'stoffhell')[i % 6], 9, L @ T(-b / 2 + 0.25 + 0.27 * (i % 6) + (0.13 if i > 5 else 0), 0.05, 0.80 + (0.21 if i > 5 else 0), 0, pi / 2))
    if art == 'lampen': [ampel4(a, L @ T(-b / 2 + 0.3 + (b - 0.6) * i / 4, -0.1 + 0.3 * (i % 2), 0.68 + 0.86), 1.0, ('lampe', 'lampet', 'lamper')[i % 3], 0.1) for i in range(5)]
def basar():   # überdachte Marktgasse: Gasse 3,4 m breit in y, Stände zu beiden Seiten, bunte Sonnensegel
    a = Bau('B4_Basar', 35, fern=1); Y = [-4.6, -2.3, 0, 2.3, 4.6]; hz = lambda i: 3.55 + 0.35 * (i % 2)
    for i, y in enumerate(Y):
        for sx in (-1, 1): balken(a, (sx * 3.75, y, 0), (sx * 3.75, y, 3.0), (0.15, 0.15), 'holz'); balken(a, (sx * 1.86, y, 0), (sx * 1.86, y, hz(i) + 0.1), (0.15, 0.15), 'holz'); balken(a, (sx * 3.9, y, 2.9), (sx * 1.7, y, hz(i) - 0.02), (0.11, 0.13), 'holzx'); a.quader((0.32, 0.32, 0.24), 'sand', T(sx * 1.86, y, 0), fase=0.04); a.quader((0.32, 0.32, 0.24), 'sand', T(sx * 3.75, y, 0), fase=0.04)
        balken(a, (-2.0, y, hz(i) + 0.06), (2.0, y, hz(i) + 0.06), (0.12, 0.14), 'holzx')
    for i in range(4):
        y0, y1 = Y[i] - 0.08, Y[i + 1] + 0.08; m = ('markr', 'markb', 'marko', 'markr')[i]; n = 5; X = [-1.95 + 3.9 * k / 8 for k in range(9)]; za, zb = hz(i) + 0.14, hz(i + 1) + 0.14
        tuch(a, [[(x, y0 + (y1 - y0) * j / n, za + (zb - za) * j / n - 0.34 * math.sin(pi * j / n) - 0.10 * (x / 1.95) ** 2) for x in X] for j in range(n + 1)], [[(x * 0.5, j * 0.4) for x in X] for j in range(n + 1)], m, 0.03)
        for sx in (-1, 1): m2 = ('markb', 'marko', 'markr', 'markb')[(i + (sx > 0)) % 4]; Q = [[(sx * (4.35 - 2.6 * j / 4), y0 + 0.1 + (y1 - y0 - 0.2) * k / 6, 2.62 + 0.72 * j / 4 - 0.16 * math.sin(pi * k / 6) - (0.24 if j < 0 else 0)) for k in range(7)] for j in (-0.0, 1, 2, 3, 4)]; R_ = [[(sx * 4.38, p[1], p[2] - 0.20 - 0.08 * (k % 2)) for k, p in enumerate(Q[0])]] + Q; R_ = R_ if sx < 0 else [z[::-1] for z in R_]; R_ = [z[::-1] for z in R_]; tuch(a, R_, [[(k * 0.36, j * 0.5) for k in range(7)] for j in range(6)], m2, 0.025)
        ampel4(a, T(0, (y0 + y1) / 2, (za + zb) / 2 - 0.30), 1.15, ('lampe', 'lampet', 'lamper', 'lampe')[i], 0.25)
    for i, (l_, r_) in enumerate((('gewuerz', 'krug'), ('stoffe', 'obst'), ('lampen', 'gewuerz'), ('obst', 'stoffe'))): y = (Y[i] + Y[i + 1]) / 2; auslage(a, -2.45, y, pi / 2, l_, b=1.95); auslage(a, 2.45, y, -pi / 2, r_, b=1.95)
    for sx, y, m in ((-1, -3.45, 'teppa'), (1, 1.15, 'teppb'), (-1, 3.45, 'teppc'), (1, -1.15, 'teppa')): teppich(a, 1.5, 1.9, T(sx * 3.78, y, 2.72, sx * pi / 2 + pi), m)
    [topf(a, sx * 3.4, y, 0, 1.1, k, m) for sx, y, k, m in ((-1, 1.2, 0, 'ton'), (1, 3.4, 0, 'tuerkis'), (1, -3.6, 2, 'ton'), (-1, -1.1, 0, 'lapis'))]; [a.quader((0.7, 0.7, 0.55), 'brett', T(sx * 3.35, y, 0, q), fase=0.03) for sx, y, q in ((-1, -4.0, 0.2), (1, 0.6, -0.3))]; return a
def stand():   # einzelner Marktstand mit Segel und Gewürzen
    a = Bau('B4_Stand', 36, fern=1); [balken(a, (sx * 1.45, y, 0), (sx * 1.45, y, h), (0.12, 0.12), 'holz') for sx in (-1, 1) for y, h in ((-0.85, 2.35), (0.95, 2.8))]; [a.quader((3.1, 0.1, 0.1), 'holzx', T(0, y, h), fase=0.02) for y, h in ((-0.85, 2.33), (0.95, 2.78))]; markise(a, 3.3, 2.5, T(0, 1.25, 2.98), 'marko', 0.55, 0.14); auslage(a, 0, -0.25, 0, 'gewuerz', b=2.6); [ampel4(a, T(sx * 0.85, -0.85, 2.34), 0.95, g, 0.12) for sx, g in ((-1, 'lampe'), (1, 'lamper'))]; teppich(a, 1.7, 1.6, T(0, 1.0, 2.7), 'teppc'); a.quader((0.7, 0.6, 0.5), 'brett', T(1.0, 0.7, 0, 0.2), fase=0.03); topf(a, -1.0, 0.75, 0, 1.0, 0); korb(a, 1.95, -0.7, 0, 'gewgelb', 1.0); korb(a, -1.95, -0.55, 0, 'datteln', 1.05); return a
def zelt():   # großes Karawanenzelt, vorn offen, mit Teppich, Kissen und Teetisch
    a = Bau('B4_Zelt', 37, fern=1); n = 8; r, zt, zs = 3.5, 2.35, 5.3; W = [tau * (i + .5) / n - pi / 2 for i in range(n)]
    for i, w in enumerate(W): balken(a, (cos(w) * r, sin(w) * r, 0), (cos(w) * r, sin(w) * r, zt), (0.11, 0.11), 'holz'); a.kristall(0.10, 0.24, 'gold', T(cos(w) * (r + 0.02), sin(w) * (r + 0.02), zt + 0.12), 6); p = V((cos(w) * (r + 1.3), sin(w) * (r + 1.3), 0)); a.rohr([(cos(w) * r, sin(w) * r, zt), tuple(p)], 0.02, 'korb', 4); a.quader((0.09, 0.09, 0.32), 'holz', M.Translation(p) @ T(0, 0, -0.08), fase=0.02)
    for i in range(n):
        w0, w1 = W[i - 1], W[i] if i else W[0] + 0; w0 = w1 - tau / n; m = 6; P = []
        for j in range(8):
            t = j / 7; rr = r * 1.06 * (1 - t) ** 1.25 + 0.12 * t; zz = zt + (zs - zt) * t - 0.16 * math.sin(pi * t); P.append([(cos(w0 + (w1 - w0) * k / m) * rr * (1 - 0.045 * math.sin(pi * k / m) * (1 - t)), sin(w0 + (w1 - w0) * k / m) * rr * (1 - 0.045 * math.sin(pi * k / m) * (1 - t)), zz - 0.10 * math.sin(pi * k / m) * (1 - t)) for k in range(m + 1)])
        rand_ = [[(p[0] * 1.005, p[1] * 1.005, p[2] - 0.22 - 0.12 * math.sin(pi * (k % 3) / 2 + 0.3)) for k, p in enumerate(P[0])]]; mt = 'stoffrot' if i % 2 else 'stoffhell'; tuch(a, rand_ + P, [[(k * 0.4, j * 0.5) for k in range(m + 1)] for j in range(9)], mt, 0.03, franse='gold')
        if i not in (0,): X = [w0 + (w1 - w0) * k / 6 for k in range(7)]; tuch(a, [[(cos(w) * (r * 0.985 + 0.05 * sin(k * 2.1)), sin(w) * (r * 0.985 + 0.05 * sin(k * 2.1)), z) for k, w in enumerate(X)] for z in (0.02, 0.9, 1.7, zt + 0.02)], [[(k * 0.4, z) for k in range(7)] for z in range(4)], 'stoffhell' if i % 2 else 'stoffrot', 0.0)
    spitze(a, zs, 0.42, 'gold'); balken(a, (0, 0, 0), (0, 0, zs), (0.16, 0.16), 'holz'); ringprofil(a, 'zknauf', [(0.10, zs - 0.12), (0.22, zs - 0.06), (0.22, zs + 0.02), (0.05, zs + 0.06)], 'gold', 10)
    for sx in (-1, 1): w = W[0] if sx > 0 else W[0] - tau / n; X = [(cos(w) * r - sx * 0.05 * k + 0.06 * sin(k * 2), sin(w) * r - 0.03 * k) for k in range(6)]; tuch(a, [[(x * (1 - 0.0) , y, z) for x, y in (X if sx < 0 else X[::-1])] for z in (0.05, 1.2, 2.2)], [[(k * 0.3, z) for k in range(6)] for z in range(3)], 'stoffgelb', 0.0); a.rohr([(cos(w) * r - sx * 0.3, sin(w) * r - 0.06, 1.15), (cos(w) * r + sx * 0.05, sin(w) * r - 0.12, 1.2)], 0.045, 'gold', 6)
    teppich(a, 2.6, 3.8, T(0, 0.3, 0.05) @ M.Rotation(-pi / 2, 4, 'X') @ T(0, 0, 1.9), 'teppa', 0.0); a.dreh([(0.55, 0.28), (0.62, 0.32), (0.62, 0.38), (0, 0.38)], 'messing', 16, T(0.9, -0.4, 0.05)); [a.quader((0.07, 0.07, 0.28), 'holz', T(0.9 + 0.4 * cos(w), -0.4 + 0.4 * sin(w), 0.06), fase=0.01) for w in (0.4, 2.0, 3.5, 5.1)]; topf(a, 0.9, -0.35, 0.43, 0.34, 2, 'messing'); [a.dreh([(0.03, 0), (0.05, 0.07), (0.045, 0.08)], 'tuerkis', 7, T(0.9 + 0.3 * cos(w), -0.4 + 0.3 * sin(w), 0.43)) for w in (0.2, 2.5, 4.4)]
    [kissen(a, x, y, 0.08, s, m, w) for x, y, s, m, w in ((1.9, -0.1, 1.2, 'stoffblau', 0.3), (1.6, 1.0, 1.2, 'stofflila', -0.2), (-1.4, 1.5, 1.4, 'stoffgelb', 0.1), (-0.6, 2.1, 1.3, 'stoffgruen', 0.4), (-1.9, 0.5, 1.2, 'stoffrot', -0.3), (0.5, 2.2, 1.3, 'stoffblau', 0.0))]; ampel4(a, T(-0.5, -0.4, 3.75), 1.3, 'lampe', 0.5); ampel4(a, T(0.7, 0.7, 3.5), 1.0, 'lampet', 0.5); [topf(a, x, y, 0, s, k, m) for x, y, s, k, m in ((-2.6, -0.9, 0.9, 0, 'ton'), (2.5, -1.3, 0.8, 2, 'tuerkis'))]; return a
def laterne4():   # Straßenlaterne: Fliesensockel, gedrehter Mast, zwei Sternlampen
    a = Bau('B4_Laterne', 38, fern=1); a.dreh([(0.42, 0), (0.42, 0.14), (0.34, 0.18)], 'sand', 8); mantel(a, 'lfuss', 0.31, 0.16, 0.86, 'sternf', 8, 0.7, 1, 1, vor=2); a.dreh([(0.33, 0.84), (0.37, 0.9), (0.37, 0.98), (0.12, 1.06)], 'kalk', 8); a.rohr([(0.03 * cos(i * 0.9), 0.03 * sin(i * 0.9), 1.0 + 0.19 * i) for i in range(12)], [0.075] * 12, 'messing', 7); a.dreh([(0.10, 3.02), (0.15, 3.1), (0.07, 3.2), (0.04, 3.42), (0, 3.55)], 'gold', 9)
    for sx in (-1, 1): a.rohr(kurve([(0, 0, 2.62), (sx * 0.34, 0, 3.05), (sx * 0.66, 0, 3.02), (sx * 0.68, 0, 2.86)], 4), 0.028, 'messing', 5); a.rohr(kurve([(0, 0, 2.35), (sx * 0.25, 0, 2.5), (sx * 0.38, 0, 2.86)], 3), 0.02, 'messing', 5); ampel4(a, T(sx * 0.68, 0, 2.88), 1.15, 'lampe', 0.06)
    return a
def springbrunnen():   # Sternbecken mit Lotusschale, Mitte des Marktplatzes
    a = Bau('B4_Springbrunnen', 39, fern=1); S_ = lambda r: [(r * (1 if i % 2 == 0 else 0.80) * cos(tau * i / 16), r * (1 if i % 2 == 0 else 0.80) * sin(tau * i / 16)) for i in range(16)]; a.platte(S_(2.75), 0, 0.14, 'sand', fase=0.04); A, Bq = S_(2.35), S_(1.98)
    for i in range(16): p, q, p2, q2 = A[i], A[(i + 1) % 16], Bq[i], Bq[(i + 1) % 16]; l = math.hypot(q[0] - p[0], q[1] - p[1]); gitter(a, [[(*p, 0.1), (*q, 0.1)], [(*p, 0.62), (*q, 0.62)]], [[(i % 2, 0), (i % 2 + l, 0)], [(i % 2, 0.5), (i % 2 + l, 0.5)]], 'sternf'); gitter(a, [[(*q2, 0.1), (*p2, 0.1)], [(*q2, 0.62), (*p2, 0.62)]], [[(0, 0), (l, 0)], [(0, 0.5), (l, 0.5)]], 'sternb'); a.platte([(p[0] * 1.03, p[1] * 1.03), (q[0] * 1.03, q[1] * 1.03), (q2[0] * 0.97, q2[1] * 0.97), (p2[0] * 0.97, p2[1] * 0.97)], 0.60, 0.72, 'kalk', fase=0.03, unten=True)
    a.platte(S_(2.0), 0.0, 0.2, 'lapis', fase=0); a.dreh([(0.42, 0.18), (0.30, 0.40), (0.20, 0.9), (0.26, 1.15), (0.62, 1.32), (1.02, 1.55), (1.06, 1.62), (0.98, 1.62), (0.6, 1.44), (0.2, 1.40), (0.13, 1.8), (0.18, 2.0), (0.44, 2.14), (0.48, 2.2), (0.40, 2.2), (0.1, 2.14), (0.07, 2.42), (0, 2.5)], 'kalk', 16); [blatt(a, (0.24 * cos(w), 0.24 * sin(w), 1.18), w, 0.95, 0.34, 0.75, 'tuerkis', None, 0.35, 4) for w in (tau * i / 12 for i in range(12))]; a.dreh([(0.09, 2.42), (0.15, 2.52), (0.08, 2.64), (0, 2.72)], 'gold', 10); return a
def boot():   # Feluke auf der Oase, Lateinersegel
    a = Bau('B4_Boot', 40, fern=1); n = 12; X = [-2.7 + 5.4 * i / n for i in range(n + 1)]; w = lambda x: 0.78 * max(0.02, 1 - (abs(x) / 2.72) ** 2.6); k = lambda x: 0.42 + 0.16 * (x / 2.7) ** 2 + 0.45 * max(0, abs(x / 2.7)) ** 5; u = lambda x: -0.32 + 0.55 * abs(x / 2.7) ** 3.5
    for sy in (-1, 1): P = [[(x, sy * w(x) * f, u(x) + (k(x) - u(x)) * t) for x in X] for f, t in ((0.0, 0), (0.62, 0.18), (0.92, 0.55), (1.0, 1.0))]; P = P if sy < 0 else [z[::-1] for z in P]; G = [[(x, j * 0.3) for x in X] for j in range(4)]; gitter(a, P, G, 'brett'); gitter(a, [[(p[0], p[1] * 0.93, p[2] + 0.02) for p in z][::-1] for z in P], G, 'brett'); a.rohr([(x, sy * w(x), k(x)) for x in X], 0.05, 'holzx', 6); a.rohr([(x, sy * w(x) * 1.02, k(x) - 0.16) for x in X], 0.035, 'tuerkis', 5)
    a.quader((3.6, 1.2, 0.05), 'holzx', T(0, 0, -0.05), fase=0); [a.quader((0.34, 1.42, 0.06), 'holzy', T(x, 0, 0.28), fase=0.015) for x in (-1.2, 0.6, 1.6)]; [a.dreh([(0.0, 0.5), (0.10, 0.62), (0.05, 0.8), (0, 0.92)], 'gold', 8, T(sx * 2.68, 0, 0.35)) for sx in (-1, 1)]; a.rohr([(0.3, 0, -0.1), (0.42, 0, 3.4)], [0.075, 0.045], 'holz', 7); ya = [(-1.9, 0.10, 1.1), (0.4, 0.08, 3.1), (2.0, 0.05, 4.7)]; a.rohr(kurve(ya, 4), [0.045, 0.055, 0.03], 'holzx', 6)
    P = []; K = kurve(ya, 3); 
    for j in range(6): t = j / 5; P.append([tuple(V(q).lerp(V((-1.3 + 1.9 * i / (len(K) - 1), 0.06, 0.75 + 0.35 * i / (len(K) - 1))), t) + V((0, 0.42 * math.sin(pi * t) * (0.4 + 0.6 * i / (len(K) - 1)), 0))) for i, q in enumerate(K)])
    gitter(a, P, [[(i * 0.35, j * 0.4) for i in range(len(K))] for j in range(6)], 'markr'); gitter(a, [z[::-1] for z in P], [[(i * 0.35, j * 0.4) for i in range(len(K))][::-1] for j in range(6)], 'markr'); ampel4(a, T(-2.35, 0, 1.55), 0.8, 'lampe', 0.05); a.rohr(kurve([(-2.6, 0, 0.8), (-2.62, 0, 1.45), (-2.35, 0, 1.55)], 3), 0.022, 'messing', 5); korb(a, 1.1, 0.1, 0.0, 'datteln', 0.8); teppich(a, 0.8, 1.2, T(-0.9, 0.0, 0.33) @ M.Rotation(-pi / 2, 4, 'X') @ T(0, 0, 0.6), 'teppb', 0.0); return a

if GRUPPE == 'b4': LISTE = [('HausA', haus_a), ('HausB', haus_b), ('HausC', haus_c), ('HausD', haus_d), ('Basar', basar), ('Stand', stand), ('Zelt', zelt), ('Laterne', laterne4), ('Springbrunnen', springbrunnen), ('Boot', boot)]
else: exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'b4_stadt.py')).read()); LISTE = STADT
if __name__ == '__main__': [f() for n, f in LISTE if will(n)]; fertig(GRUPPE, WAS)
