# Arena der Ebene 2: der Winterhof (Schlosshof des Frostriesen). Aufruf: python3 a2.py [schau|backe]
from werk import *
import zeichen as Z, boden as B, numpy as np
WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'

# ---- Bilder: Schneeflocken, Runen, Glasfenster
def grav(name, b, h, fn): q = Z.Blatt(b, h); fn(q); return bild(name, q.feld(1.2))
def flocke(q, x, y, r, br, arme=6, a0=-pi / 2, zweige=((0.35, 0.26), (0.58, 0.30), (0.80, 0.18)), w=255):
    s = q.b / q.h; P = lambda a, d, o=0: (x + math.cos(a) * d - math.sin(a) * o, y + s * (math.sin(a) * d + math.cos(a) * o))
    for k in range(arme):
        a = a0 + tau * k / arme; q.linie([P(a, 0), P(a, r)], br, w)
        for d, l in zweige:
            for e in (-1, 1): q.linie([P(a, d * r), (x + math.cos(a) * d * r + math.cos(a + e * pi / 3) * l * r, y + s * (math.sin(a) * d * r + math.sin(a + e * pi / 3) * l * r))], br * 0.8, w)
        q.linie([P(a, r * 0.98), P(a, r)], br * 1.9, w)
    return q
def fries(q): [flocke(q, (i + 0.5) / 7, 0.5, 0.055, 0.0065, zweige=((0.55, 0.34),)) for i in range(7)]; [q.linie([(0, y), (1, y)], 0.006) for y in (0.08, 0.92)]; [q.linie([(i / 7, 0.2), (i / 7 + 0.018, 0.5), (i / 7, 0.8), (i / 7 - 0.018, 0.5)], 0.004, zu=True) for i in range(8)]
def runensaeule(q): [Z.rune(q, [3, 7, 1, 10, 5, 8][i], 0.5, 0.10 + i * 0.16, 0.105, 0.11) for i in range(6)]
def grosseflocke(q): flocke(q, 0.5, 0.5, 0.44, 0.035); q.kreis(0.5, 0.5, 0.12, 0.022)
G_FRIES, G_RUNE, G_FLOCKE = grav('fries', 1792, 256, fries), grav('runensaeule', 256, 1536, runensaeule), grav('flocke', 768, 768, grosseflocke)
def glas(name, art, b=640, h=1120, saat=1):   # Glasfenster: Zellen mit Bleistegen, gefärbt nach einem gemalten Bild
    u, v = np.meshgrid((np.arange(b) + 0.5) / b, (np.arange(h) + 0.5) / h); as_ = h / b; nx = 13
    d, steg, nr = B.zellen(u * nx + 20, v * nx * as_ + 7, saat, 0.85); lin = B.lin; ss = B.ss; mix = B.mix
    # Farbe in der Zellmitte: grob gerastertes Bild
    uu, vv = u + (nr - 0.5) * 0.03, v + (nr * 7 % 1 - 0.5) * 0.03
    def mal(u, v):
        x, y = (u - 0.5), (v - 0.5) * as_; C = mix(mix(lin('101c58') * np.ones(u.shape + (3,)), lin('2058c0'), ss(0.05, 0.45, v)), lin('58d0e8'), ss(0.35, 0.66, v))
        for k, (f, c, l) in enumerate((('4cf0b8', 0.30, 0.07), ('b468ff', 0.40, 0.06), ('ff7ad0', 0.20, 0.05))): w = np.exp(-((v - c - 0.07 * np.sin(u * 7 + k * 2)) / l) ** 2); C = mix(C, lin(f), np.clip(w * (0.95 if art == 'aurora' else 0.55), 0, 1))
        if art == 'aurora':
            for m, (f1, f2, yb, st) in enumerate((('d8ecff', '7fa8e0', 0.70, 2.7), ('f6fbff', '4a78c8', 0.80, 2.2))):
                q = 1e9
                for px, ph in (((0.18, 0.2), (0.52, 0.29), (0.86, 0.22)) if m == 0 else ((0.02, 0.18), (0.36, 0.20), (0.70, 0.24), (1.02, 0.16))): q = np.minimum(q, (yb - ph) + np.abs(u - px) * st * 0.42)
                k = v > q; C = np.where(k[..., None], np.where(((u * 7 + v * 9) % 1 > 0.5)[..., None], lin(f1), lin(f2)), C)
            k = v > 0.845 - 0.10 * np.abs(((u * 6.5) % 1) - 0.5) * 2 * (0.6 + 0.4 * np.sin(np.floor(u * 6.5) * 5)); C = np.where(k[..., None], lin('0c5a6a') * (0.7 + 0.8 * nr[..., None]), C)
            r = np.hypot(x, y + 0.42); C = mix(C, lin('fff2c0'), ss(0.30, 0.0, r) * 0.75)
        else:
            r, a = np.hypot(x, y + 0.36), np.arctan2(y + 0.36, x); bl = np.abs(((a / tau * 12) % 1) - 0.5) * 2
            C = np.where((r < 0.44)[..., None], np.where((r < 0.13)[..., None], lin('fff0b0'), np.where((r < 0.27 + 0.13 * bl)[..., None], np.where((np.floor(a / tau * 12) % 2 == 0)[..., None], lin('ff6cc4'), lin('a45cff')), lin('38c8f0'))), C)
            q = np.abs((u * 5 + v * 5 * as_) % 1 - 0.5) + np.abs((u * 5 - v * 5 * as_) % 1 - 0.5); C = np.where(((v > 0.62) & (q > 0.62))[..., None], lin('ffc850'), C); C = np.where(((v > 0.62) & (q < 0.28))[..., None], lin('c070ff'), C)
        return C
    C = mal(uu, vv) * (0.72 + 0.55 * nr)[..., None]; streif = 0.85 + 0.3 * B.fbm(u * 9, v * 40, 3, 2)
    q = Z.Blatt(b, h); flocke(q, 0.5, 0.30 if art == 'aurora' else 0.29, 0.30, 0.016); weiss = q.feld(0.8) if art == 'aurora' else 0 * u
    C = mix(C, lin('f8ffff'), weiss * 0.95); blei = 1 - ss(0.035, 0.085, steg); blei = blei * (1 - weiss); rk = Z.Blatt(b, h); [rk.linie([(x, 0), (x, 1)], 0.022) for x in (0.0, 0.335, 0.665, 1.0)]; [rk.linie([(0, y), (1, y)], 0.016) for y in (0.44, 0.66, 0.88)]; blei = np.maximum(blei, rk.feld(0.8)); C = np.clip(C * streif[..., None], 0, 1)
    F_ = mix(C * 0.95, lin('141a2c'), blei); G = C * ((1 - blei) * (0.55 + 0.35 * streif))[..., None]; return buntbild(name, F_), buntbild(name + '_g', np.clip(G, 0, 1))
F1, F2 = glas('fenster1', 'aurora', saat=1), glas('fenster2', 'rose', saat=2)
def wappen(b=512, h=1024):   # Banner: Nachtblau mit Silberflocke, Goldborte und Krone
    u, v = np.meshgrid((np.arange(b) + 0.5) / b, (np.arange(h) + 0.5) / h); C = B.mix(B.lin('16307c') * np.ones((h, b, 3)), B.lin('3a1a78'), B.ss(0.2, 1.0, v)); f = 0.82 + 0.3 * B.fbm(u * 60, v * 6, 3, 1); C = C * f[..., None]
    q = Z.Blatt(b, h); flocke(q, 0.5, 0.36, 0.34, 0.032); C = B.mix(C, B.lin('e8f4ff'), q.feld(1)); q = Z.Blatt(b, h); [q.linie([(x, 0), (x, 1)], 0.03) for x in (0.07, 0.93)]; q.linie([(0.07, 0.035), (0.93, 0.035)], 0.03); q.linie([(0.22, 0.80), (0.22, 0.66), (0.36, 0.73), (0.5, 0.63), (0.64, 0.73), (0.78, 0.66), (0.78, 0.80)], 0.03, zu=True); [q.kreis(x, 0.72, 0.022) for x in (0.36, 0.5, 0.64)]; return buntbild('wappen', B.mix(C, B.lin('f0c860'), q.feld(1)))

# ---- Stoffe
SCHNEE = ('b8cce6', 'ffffff', 0.30, 0.45); EISK = ('ffffff', 0.55)
st = dict(stueck=0.22, kante=EISK, fuge=('1c2c50', 0.72), belag=SCHNEE, fuss=('a8c4e8', 0.7, 0.35), relief=0.55, tiefe=0.05)
MAR = [(0, '8496b4'), (0.35, 'a9bcd4'), (0.7, 'cfdcea'), (1, 'eef4fa')]
stoff('marmor', MAR, 0.8, ader=('7488ac', 0.03, 0.55, 0.9), **st)
stoff('wand', MAR, 0.8, ader=('7c90b2', 0.03, 0.4, 0.8), **{**st, 'ziegel': (1.25, 0.52, 0.018, 0.35)})
stoff('fries', MAR, 0.8, **{**st, 'gravur': dict(bild=G_FRIES, farbe='e9c768', tiefe=0.8, deck=0.9)})
LAP = [(0, '0b1a4a'), (0.4, '16358a'), (0.75, '2754b8'), (1, '5688dc')]; lp = dict(stueck=0.15, kante=('9cc4ff', 0.6), fuge=('050a24', 0.8), ader=('e8c46a', 0.012, 0.75, 1.3), relief=0.35, tiefe=0.03)
stoff('lapis', LAP, 1.4, belag=('b8cce6', 'ffffff', 0.18, 0.4), **lp)
stoff('nische', LAP, 1.4, **{**lp, 'glut': None, 'verlauf': (5.6, 0.5, '5a3cb0')})
stoff('sockel_f', LAP, 1.4, **{**lp, 'gravur': dict(bild=G_FLOCKE, farbe='dff4ff', tiefe=0.6, glut='58d8ff', deck=0.95)})
stoff('gold', [(0, '7a4c14'), (0.5, 'c88e2c'), (1, 'f2cc66')], 1.5, stueck=0.1, kante=('fff2b8', 0.9), fuge=('2a1606', 0.75), glanz=('ffe9a0', 0.75, '5c360e'), relief=0.35, tiefe=0.03, belag=('b8cce6', 'ffffff', 0.10, 0.4))
stoff('silber', [(0, '5a6c8c'), (0.5, '9cb0cc'), (1, 'dce8f6')], 1.5, stueck=0.12, kante=('ffffff', 0.9), fuge=('101a34', 0.8), glanz=('f4faff', 0.7, '3a4a6c'), relief=0.4, tiefe=0.03, belag=('b8cce6', 'ffffff', 0.14, 0.4))
EIS = [(0, '1a60ac'), (0.35, '3a98dc'), (0.7, '86d0f6'), (1, 'e4fbff')]; ei = dict(stueck=0.3, kante=('ffffff', 0.95), kantenweite=0.05, fuge=('0c3c80', 0.55), relief=0.45, tiefe=0.06, belag=('cfe0f4', 'ffffff', 0.12, 0.35))
stoff('eis', EIS, 1.2, glut=('03101e', '0e4668'), **ei); stoff('eisglut', [(0, '3aa8e8'), (0.5, '8ce4ff'), (1, 'f4ffff')], 1.4, glut=('1c86b8', '8cecff'), **{**ei, 'belag': None}); stoff('eisfall', EIS, 1.0, **{**ei, 'streck': (2.2, 2.2, 0.35), 'glut': ('041828', '2088b4')})
stoff('schnee', [(0, 'c4d6ec'), (0.5, 'e6effa'), (1, 'ffffff')], 1.0, stueck=0.05, kante=('ffffff', 0.3), fuge=('7c9ccc', 0.55), relief=0.5, tiefe=0.05)
stoff('glas1', MAR, 1.0, stueck=0, relief=0.3, tiefe=0.02, gemaelde=dict(farbe=F1[0], glut=F1[1]), fuge=('0a1030', 0.5)); stoff('glas2', MAR, 1.0, stueck=0, relief=0.3, tiefe=0.02, gemaelde=dict(farbe=F2[0], glut=F2[1]), fuge=('0a1030', 0.5))
stoff('tuch', [(0, '10245c'), (1, '2c4cae')], 1.0, stueck=0, relief=0.5, tiefe=0.04, gemaelde=dict(farbe=wappen()), fuge=('060a20', 0.7)); stoff('samt', [(0, '1a1050'), (0.5, '3a2090'), (1, '6a48c8')], 2.0, stueck=0.05, kante=('b8a0ff', 0.5), fuge=('08041c', 0.8), relief=0.4, tiefe=0.03)
stoff('rune', LAP, 1.4, **{**lp, 'ader': None, 'gravur': dict(bild=G_RUNE, farbe='e8fbff', tiefe=0.7, glut='64dcff', deck=0.95)}); stoff('auge', [(0, '80f0ff'), (1, 'ffffff')], 1.0, glut=('70e8ff', 'd8ffff'))
stoff('kohle', [(0, '14161e'), (0.5, '2a2c38'), (1, '4a4a58')], 3.0, stueck=0.2, kante=('ffb060', 0.5), fuge=('000000', 0.8), ader=('ff9a3c', 0.05, 0.9, 1.6, 'ff7a20')); stoff('laterne', [(0, 'ffc860'), (1, 'fff0b8')], 2.0, glut=('ffa040', 'ffe098'), fuge=('301808', 0.4))

# ---- Bauglieder
def kissen(a, br, t, h, lage): a.haube((br, t, h), 'schnee', lage)
def profil(aus, vor, y0, stufen=3):   # gestuftes Rahmenprofil: außen breit und vorn, nach innen zurückspringend
    P = [(aus, y0)]; 
    for i in range(stufen): f0, f1 = 1 - i / stufen, 1 - (i + 1) / stufen; P += [(aus * f0, y0 - vor * (0.45 + 0.55 * f0)), (aus * (f1 + 0.10 if i < stufen - 1 else 0.0), y0 - vor * (0.45 + 0.55 * f0))]
    return P + [(0.0, y0)]
def kristalle(a, l, mat='eis'):   # [(x, y, z, r, h, neig_x, neig_y)]
    for x, y, z, r, h, rx, ry in l: a.kristall(r, h, mat, T(x, y, z, a.r.random() * 6, rx, ry), 6, spitze=0.3)
def sims(a, x0, x1, z, tief, mat='marmor'):   # kräftiges Gesims mit Goldleiste
    b = x1 - x0; m = (x0 + x1) / 2; a.quader((b, tief * 0.72, 0.16), mat, T(m, -tief * 0.36, z), fase=0.03); a.quader((b, tief * 0.80, 0.09), 'gold', T(m, -tief * 0.40, z + 0.15), fase=0.03); a.quader((b, tief, 0.22), mat, T(m, -tief / 2, z + 0.24), fase=0.05, seg=2)
BREIT = 7.7; HOCH = 6.05
def sockelzone(a, fr=True):   # unten: Stufe, Sockel mit Fries
    a.quader((BREIT, 1.12, 0.28), 'marmor', T(0, -0.56, -0.1), fase=0.05, seg=2); a.quader((BREIT, 0.86, 0.72), 'fries' if fr else 'marmor', T(0, -0.43, 0.16), fase=0.03, grav=dict(b=BREIT, h=0.62, z=0.05)); a.quader((BREIT, 0.96, 0.14), 'marmor', T(0, -0.48, 0.88), fase=0.04, seg=2)
def krone(a, wimperg=None, saat=0):   # oben: Gesims, Zinnenkamm aus Eis und Schnee
    sims(a, -BREIT / 2, BREIT / 2, HOCH, 0.95); 
    for x0, x1 in ((-BREIT / 2 + 0.6, -1.9 if wimperg else BREIT / 2 - 0.6), (1.9, BREIT / 2 - 0.6)) if wimperg else ((-BREIT / 2 + 0.6, BREIT / 2 - 0.6),):
        n = max(1, round((x1 - x0) / 0.95))
        for i in range(n): x = x0 + (x1 - x0) * (i + 0.5) / n; h = 0.62 + 0.18 * ((i + saat) % 2); a.quader((0.56, 0.4, h), 'marmor', T(x, -0.42, HOCH + 0.44), fase=0.05, keil=(0.8, 0.8)); a.kristall(0.13, 0.5, 'eis', T(x, -0.42, HOCH + 0.42 + h, x * 9), 5)
    a.zapfen((-BREIT / 2 + 0.55, -0.88, HOCH + 0.25), (BREIT / 2 - 0.55, -0.88, HOCH + 0.25), 20, 'eis', (0.2, 0.85), 0.055)
    kissen(a, BREIT - 0.9, 0.7, 0.16, T(0, -0.5, HOCH + 0.44))

# Strebepfeiler an den Ecken des Hofs: verdeckt die Fuge zweier Wandstücke, trägt Fiale und Laterne
a = Bau('AR2_Strebe', 3, dichte=1.25, rueck=0.3)
a.quader((1.55, 1.45, 0.34), 'marmor', T(0, -0.70, -0.1), fase=0.06, seg=2); a.quader((1.28, 1.22, 1.0), 'sockel_f', T(0, -0.61, 0.22), fase=0.05, grav=dict(b=1.05, h=0.95, z=0.02)); a.quader((1.42, 1.34, 0.18), 'gold', T(0, -0.66, 1.2), fase=0.05)
a.quader((1.05, 1.02, 3.3), 'marmor', T(0, -0.51, 1.36), fase=0.07, seg=2); a.quader((0.42, 0.16, 2.5), 'rune', T(0, -1.02, 1.8), fase=0.03, grav=dict(b=0.42, h=2.4, z=0.05)); [a.rohr([(sx * 0.46, -1.02, 1.4), (sx * 0.46, -1.02, 4.6)], 0.10, 'silber', 7, spitz=False) for sx in (-1, 1)]
a.quader((1.3, 1.25, 0.3), 'marmor', T(0, -0.62, 4.62), fase=0.07, seg=2); a.quader((1.12, 1.08, 0.12), 'gold', T(0, -0.6, 4.9), fase=0.03); a.quader((0.92, 0.9, 1.7), 'marmor', T(0, -0.52, 5.0), fase=0.06, seg=2); a.quader((1.16, 1.14, 0.2), 'marmor', T(0, -0.55, 6.66), fase=0.06, seg=2)
a.kristall(0.52, 2.5, 'eis', T(0, -0.55, 6.8), 8, spitze=0.72, fuss=1.0); kristalle(a, [(sx * 0.42, -0.55 + sy * 0.38, 6.78, 0.13, 0.85, 0, 0) for sx in (-1, 1) for sy in (-1, 1)]); kissen(a, 1.2, 0.5, 0.14, T(0, -1.05, 1.36)); a.zapfen((-0.6, -1.22, 4.64), (0.6, -1.22, 4.64), 5, 'eis', (0.2, 0.6), 0.05)
# Wandleuchter: Eisarm mit warmer Laterne
a.rohr(kurve([(0, -1.05, 4.3), (0, -1.5, 4.45), (0, -1.75, 4.2), (0, -1.75, 4.0)], 4), 0.045, 'gold', 6); a.quader((0.34, 0.34, 0.07), 'gold', T(0, -1.75, 3.93), fase=0.02); a.quader((0.25, 0.25, 0.42), 'laterne', T(0, -1.75, 3.51), fase=0.03); [a.quader((0.035, 0.035, 0.42), 'gold', T(sx * 0.14, -1.75 + sy * 0.14, 3.51), fase=0) for sx in (-1, 1) for sy in (-1, 1)]; a.quader((0.36, 0.36, 0.06), 'gold', T(0, -1.75, 3.46), fase=0.02); a.kristall(0.09, 0.3, 'eisglut', T(0, -1.75, 3.48, 0, pi), 5)

# Fensterstück: großes Spitzbogenfenster mit Glasmalerei und Ziergiebel
w, zs, zk, zt = 1.55, 1.45, 3.55, 5.55; bo = spitzbogen(w, zs, zk, zt, 9)
for nr in ('1', '2'): a = Bau('AR2_Glas' + nr, 40, dichte=1.5); a.scheibe(bo, -0.09, 'glas' + nr, uv=(-w, zs, w, zt))
def fenster(name, saat):
    a = Bau(name, saat, rueck=0.3); sockelzone(a)
    a.wandloch(spitzbogen(w + 0.42, zs - 0.35, zk, zt + 0.52, 9), -BREIT / 2, BREIT / 2, 1.0, HOCH + 0.02, -0.42, 'wand')
    a.leiste(spitzbogen(w + 0.42, zs - 0.35, zk, zt + 0.52, 9), [(-0.02, -0.1), (-0.02, -0.52), (0.13, -0.58), (0.16, -0.40)], 'marmor'); a.leiste(spitzbogen(w + 0.16, zs, zk, zt + 0.2, 9), [(0.24, -0.08), (0.24, -0.36), (0.12, -0.44), (0.0, -0.36), (0.0, -0.08)], 'lapis'); a.leiste(bo, [(0.18, -0.06), (0.18, -0.26), (0.09, -0.33), (0.0, -0.26), (0.0, -0.06)], 'gold')
    # Maßwerk: zwei Stäbe, Flocke im Bogenfeld
    for x in (-0.515, 0.515): a.quader((0.10, 0.16, 2.75), 'marmor', T(x, -0.17, zs), fase=0.03)
    a.leiste(spitzbogen(0.46, 3.6, 3.62, 4.3, 5), [(0.07, -0.08), (0.07, -0.22), (-0.03, -0.22), (-0.03, -0.08)], 'marmor'); [a.leiste([(x * 1.03 + sx, z - 0.16) for x, z in spitzbogen(0.46, 3.6, 3.62, 4.2, 5)], [(0.07, -0.08), (0.07, -0.22), (-0.03, -0.22), (-0.03, -0.08)], 'marmor') for sx in (-1.02, 1.02)]
    # Ziergiebel über dem Fenster
    G = [(-2.35, 5.05), (0, 7.75), (2.35, 5.05)]; a.leiste(G, [(0.0, -0.45), (0.0, -0.98), (0.26, -0.98), (0.26, -0.45)], 'marmor'); a.leiste([(x * 0.96, z - 0.06) for x, z in G], [(-0.02, -0.5), (-0.02, -0.88), (0.05, -0.92), (0.07, -0.5)], 'gold'); a.scheibe([(-1.5, 6.0), (1.5, 6.0), (0, 7.62)], -0.62, 'lapis'); a.scheibe([(-0.6, 6.05), (0.6, 6.05), (0.6, 7.25), (-0.6, 7.25)], -0.63, 'sockel_f'); a.quader((3.3, 0.55, 0.12), 'marmor', T(0, -0.62, 5.98), fase=0.02)
    a.kristall(0.16, 0.95, 'eisglut', T(0, -0.70, 7.95), 6, spitze=0.6); a.quader((0.36, 0.5, 0.24), 'gold', T(0, -0.70, 7.78), fase=0.05); [a.kristall(0.10, 0.42, 'eis', T(sx * t * 2.35, -0.72, 7.98 - t * 2.7, 0, 0, sx * 0.35), 5) for sx in (-1, 1) for t in (0.3, 0.55, 0.8)]
    # schlanke Dienste neben dem Fenster
    for sx in (-1, 1): a.dreh([(0.20, 1.0), (0.20, 1.12), (0.13, 1.2), (0.12, 4.75), (0.2, 4.9), (0.24, 5.05)], 'silber', 9, T(sx * 2.3, -0.66, 0)); a.dreh([(0.17, 2.95), (0.19, 3.02), (0.17, 3.1)], 'gold', 9, T(sx * 2.3, -0.66, 0)); a.quader((0.34, 0.16, 3.2), 'lapis', T(sx * 3.02, -0.45, 1.5), fase=0.04); a.leiste(spitzbogen(0.24, 1.42, 4.5, 4.98, 4), [(0.0, -0.42), (0.0, -0.56), (0.09, -0.56), (0.09, -0.42)], 'gold', lage=T(sx * 3.02, 0, 0))
    a.quader((2 * w + 0.7, 0.62, 0.16), 'marmor', T(0, -0.52, zs - 0.42), fase=0.04, seg=2); kissen(a, 2 * w + 0.4, 0.45, 0.26, T(0, -0.48, zs - 0.28)); a.zapfen((-w - 0.2, -0.80, zs - 0.4), (w + 0.2, -0.80, zs - 0.4), 11, 'eis', (0.12, 0.42), 0.04)
    kissen(a, 2.4, 0.5, 0.3, T(-2.5, -0.85, 0.12)); kissen(a, 1.7, 0.45, 0.24, T(2.9, -0.88, 0.12)); kissen(a, 1.4, 0.4, 0.15, T(-2.9, -0.55, 1.0)); kissen(a, 1.4, 0.4, 0.14, T(2.9, -0.55, 1.0)); krone(a, True, saat); return a
fenster('AR2_Fenster', 5)

# Ritternische: Standbild des Eiskönigs auf Sockel in einer goldgerahmten Rundbogennische
a = Bau('AR2_Ritter', 9, rueck=0.3); sockelzone(a); w = 1.72; bo = rundbogen(w, 1.0, 4.1, 14); a.wandloch(rundbogen(w + 0.4, 1.0, 4.1, 14), -BREIT / 2, BREIT / 2, 1.0, HOCH + 0.02, -0.42, 'wand')
a.dreh([(w, 1.0), (w, 4.1)], 'nische', 12, T(0, -0.02, 0), bogen=(0, pi), streck=0.02, innen=True); a.scheibe(bo, 0.0, 'nische'); a.leiste(rundbogen(w + 0.4, 1.0, 4.1, 14), [(-0.02, -0.1), (-0.02, -0.54), (0.14, -0.6), (0.18, -0.40)], 'marmor'); a.leiste(rundbogen(w + 0.16, 1.0, 4.1, 14), [(0.24, -0.02), (0.24, -0.40), (0.12, -0.48), (0.0, -0.40), (0.0, -0.02)], 'gold')
for i in range(7): w_ = pi * (i + 0.5) / 7; a.kristall(0.10, 0.62, 'eisglut', T(math.cos(w_) * 1.32, -0.12, 4.1 + math.sin(w_) * 1.32) @ M.Rotation(-(w_ - pi / 2), 4, 'Y') @ T(0, 0, -0.25), 5, spitze=0.4)
for sx in (-1, 1): a.quader((0.7, 0.3, 3.3), 'marmor', T(sx * 2.95, -0.42, 1.0), fase=0.05); a.quader((0.46, 0.12, 2.9), 'tuch', T(sx * 2.95, -0.62, 1.25), fase=0.02, grav=dict(b=0.5, h=2.9, z=0.0)); a.quader((0.9, 0.45, 0.22), 'gold', T(sx * 2.95, -0.52, 4.25), fase=0.05); kristalle(a, [(sx * 2.95, -0.55, 4.45, 0.15, 0.8, 0, 0), (sx * 2.7, -0.5, 4.45, 0.1, 0.5, 0, -0.3), (sx * 3.2, -0.5, 4.45, 0.1, 0.45, 0, 0.3)])
def ritter(a, L, s=1.0):   # Eisritter, Hände auf dem Schwertknauf
    a.lage = L @ M.Scale(s, 4); D = lambda P, mat, n=14, **k: a.dreh(P, mat, n, **k)
    falten = lambda i: 1 + 0.09 * (1 if i % 2 else -1); D([(0.86, 0.0), (0.74, 0.5), (0.58, 1.25), (0.50, 1.75)], 'samt', 18, kante=falten, streck=0.74); D([(0.88, 0.0), (0.90, 0.07), (0.85, 0.12)], 'gold', 18, kante=falten, streck=0.75)
    a.quader((0.46, 0.08, 1.55), 'tuch', T(0, -0.52, 0.12, 0, -0.10), fase=0.02, grav=dict(b=0.5, h=1.6, z=0)); D([(0.50, 1.70), (0.54, 1.78), (0.50, 1.9)], 'gold', 14, streck=0.76); D([(0.46, 1.82), (0.60, 2.25), (0.70, 2.62), (0.62, 2.9), (0.34, 3.04), (0.20, 3.1)], 'silber', 14, streck=0.72)
    a.kristall(0.13, 0.4, 'eisglut', T(0, -0.52, 2.32, 0, 0.1), 6); a.quader((0.5, 0.1, 0.42), 'gold', T(0, -0.46, 2.28, 0, -0.08), fase=0.06, keil=(1.2, 1))
    for sx in (-1, 1):
        [a.dreh([(0.44 - 0.06 * i, 0.0), (0.42 - 0.06 * i, 0.12), (0.28 - 0.04 * i, 0.27), (0, 0.34)], 'silber' if i != 1 else 'gold', 10, T(sx * (0.80 + 0.03 * i), 0.0, 2.55 + 0.11 * i, 0, 0, sx * 0.42)) for i in range(3)]; kristalle(a, [(sx * 0.95, 0, 2.95, 0.09, 0.5, 0, sx * 0.5), (sx * 0.78, 0.05, 3.0, 0.07, 0.38, 0, sx * 0.2)])
        a.rohr(kurve([(sx * 0.82, 0, 2.62), (sx * 0.92, -0.18, 2.15), (sx * 0.62, -0.62, 1.98), (sx * 0.16, -0.86, 2.08)], 4), lauf([0.21, 0.19, 0.17, 0.14], 13), 'silber', 8); a.dreh([(0.24, -0.12), (0.26, 0.0), (0.2, 0.12)], 'gold', 8, T(sx * 0.62, -0.62, 1.98, 0, 1.2, 0)); a.quader((0.2, 0.24, 0.22), 'silber', T(sx * 0.11, -0.88, 2.0), fase=0.06)
    a.quader((0.26, 0.07, 1.72), 'rune', T(0, -0.90, 0.12), fase=0.03, keil=(1.15, 1), grav=dict(b=0.26, h=1.6, z=0.05)); a.kristall(0.13, 0.24, 'silber', T(0, -0.90, 0.14, 0, pi), 4); a.quader((0.78, 0.13, 0.13), 'gold', T(0, -0.90, 1.82), fase=0.04); a.quader((0.10, 0.10, 0.42), 'samt', T(0, -0.90, 1.92), fase=0.03); a.fels((0.22, 0.22, 0.2), 'gold', T(0, -0.90, 2.28), fein=2, rau=0, schnitte=0)
    D([(0.19, 3.02), (0.24, 3.12), (0.30, 3.24), (0.32, 3.46), (0.27, 3.64), (0.12, 3.76), (0, 3.79)], 'silber', 12, streck=1.05); a.quader((0.30, 0.09, 0.05), 'auge', T(0, -0.315, 3.40), fase=0.01); a.quader((0.07, 0.12, 0.42), 'gold', T(0, -0.31, 3.2), fase=0.02); D([(0.33, 3.52), (0.36, 3.56), (0.33, 3.62)], 'gold', 12)
    [a.kristall(0.065, 0.42 if i % 2 == 0 else 0.28, 'eis', T(math.cos(w) * 0.32, math.sin(w) * 0.32, 3.56, 0, -math.sin(w) * 0.25, math.cos(w) * 0.25), 5) for i, w in enumerate(tau * k / 8 + pi / 8 for k in range(8))]; a.lage = M.Identity(4)
a.quader((2.2, 1.5, 0.3), 'marmor', T(0, -0.72, 0.98), fase=0.05, seg=2); a.quader((1.9, 1.3, 0.34), 'fries', T(0, -0.68, 1.26), fase=0.04, grav=dict(b=3.6, h=0.3, z=0.02)); ritter(a, T(0, -0.62, 1.58), 1.0)
kissen(a, 1.5, 0.4, 0.22, T(-2.9, -0.6, 1.0)); kissen(a, 1.5, 0.4, 0.2, T(2.9, -0.6, 1.0)); kissen(a, 2.0, 0.5, 0.3, T(-2.4, -0.85, 0.12)); kissen(a, 2.2, 0.5, 0.26, T(2.4, -0.85, 0.12)); krone(a, False)

# Gefrorener Wasserfall: Wolfskopf, Eisvorhang, Becken
a = Bau('AR2_Eisfall', 13, rueck=0.3, dichte=0.9); sockelzone(a); w = 1.75; bo = rundbogen(w, 1.0, 4.0, 14); a.wandloch(rundbogen(w + 0.4, 1.0, 4.0, 14), -BREIT / 2, BREIT / 2, 1.0, HOCH + 0.02, -0.42, 'wand'); a.scheibe(bo, 0.0, 'nische'); a.leiste(rundbogen(w + 0.4, 1.0, 4.0, 14), [(-0.02, -0.02), (-0.02, -0.54), (0.14, -0.6), (0.18, -0.40)], 'marmor'); a.leiste(rundbogen(w + 0.18, 1.0, 4.0, 14), [(0.22, -0.02), (0.22, -0.42), (0.11, -0.5), (0.0, -0.42), (0.0, -0.02)], 'silber')
for k in range(15):
    x = (k - 7) * 0.19 + a.r.uniform(-0.05, 0.05); q = 1 - abs(k - 7) / 9; z0 = 4.55 + 0.7 * q + a.r.uniform(-0.1, 0.1); y = -0.28 - 0.25 * q; r = a.r.uniform(0.13, 0.24); ze = a.r.choice((0.55, 0.7, 1.6, 0.6)) if k % 3 else 0.5
    W = kurve([(x * 0.7, y + 0.15, z0), (x * 0.85, y - 0.12, z0 - 0.5), (x * 1.0, y - 0.22, (z0 + ze) / 2), (x * 1.12, y - 0.35 - 0.2 * q, ze)], 4); a.rohr(W, lauf([r * 0.6, r, r * 1.05, r * (1.35 if ze < 1 else 0.1)], len(W)), 'eisfall', 7, rau=0.05, riefen=0.14, dreh=0.4)
a.zapfen((-1.5, -0.36, 4.7), (1.5, -0.36, 4.7), 12, 'eisfall', (0.6, 1.7), 0.10); a.zapfen((-1.0, -0.62, 5.2), (1.0, -0.62, 5.2), 7, 'eis', (0.4, 1.1), 0.09)
# Wolfskopf
a.lage = T(0, -0.62, 5.25, 0, 0.12); a.fels((0.95, 0.8, 0.85), 'silber', T(0, 0.1, -0.35), fein=3, rau=0.06, schnitte=0); a.quader((0.42, 0.72, 0.34), 'silber', T(0, -0.52, -0.2), fase=0.10, seg=2, keil=(0.8, 0.86)); a.quader((0.34, 0.52, 0.14), 'silber', T(0, -0.42, -0.42, 0, 0.2), fase=0.05); a.quader((0.17, 0.12, 0.12), 'lapis', T(0, -0.86, 0.02), fase=0.03); [a.kristall(0.15, 0.55, 'silber', T(sx * 0.32, 0.05, 0.28, 0, 0, sx * 0.25), 4, spitze=0.8) for sx in (-1, 1)]; [a.quader((0.14, 0.08, 0.07), 'auge', T(sx * 0.2, -0.30, 0.12, 0, 0, sx * 0.35), fase=0.02) for sx in (-1, 1)]; [a.kristall(0.035, 0.16, 'eis', T(sx * x, -0.72, -0.2, 0, pi), 4) for sx in (-1, 1) for x in (0.06, 0.13)]; [a.fels((0.4, 0.35, 0.5), 'silber', T(sx * 0.44, 0.15, -0.5 - 0.1 * i, 0, 0, sx * 0.3), fein=1, rau=0.2, schnitte=2) for sx in (-1, 1) for i in range(2)]; a.lage = M.Identity(4)
# Becken
a.dreh([(2.0, -0.1), (2.0, 0.2), (1.9, 0.26), (1.86, 0.62), (2.02, 0.72), (2.02, 0.86), (1.8, 0.88), (1.74, 0.66), (0, 0.66)], 'marmor', 20, T(0, -0.35, 0), bogen=(pi, tau), streck=0.62); a.dreh([(1.95, 0.64), (1.99, 0.69), (1.95, 0.74)], 'gold', 20, T(0, -0.35, 0), bogen=(pi, tau), streck=0.62); a.dreh([(1.76, 0.74), (0.9, 0.84), (0, 0.9)], 'eisfall', 16, T(0, -0.35, 0), bogen=(pi, tau), streck=0.6, rau=0.05)
kristalle(a, [(-0.9, -1.0, 0.7, 0.16, 0.75, 0.2, -0.35), (-0.55, -1.15, 0.72, 0.12, 0.5, 0.35, -0.1), (0.85, -1.0, 0.7, 0.18, 0.85, 0.25, 0.3), (0.4, -1.2, 0.72, 0.1, 0.42, 0.4, 0.1), (0.0, -1.1, 0.75, 0.14, 0.55, 0.3, 0)], 'eisglut'); kristalle(a, [(-2.5, -0.9, 0.0, 0.26, 1.5, 0.1, -0.2), (-2.9, -0.8, 0.0, 0.2, 1.0, 0.15, -0.45), (-2.15, -1.05, 0.0, 0.16, 0.8, 0.35, 0.05), (2.55, -0.9, 0.0, 0.28, 1.7, 0.1, 0.18), (3.0, -0.85, 0.0, 0.18, 0.95, 0.2, 0.45)])
for sx in (-1, 1): a.quader((0.6, 0.2, 2.9), 'lapis', T(sx * 2.95, -0.42, 1.35), fase=0.05); a.leiste([(sx * 2.95 + x, z) for x, z in rundbogen(0.32, 1.3, 4.25, 8)], [(0.0, -0.4), (0.0, -0.56), (0.1, -0.56), (0.1, -0.4)], 'gold'); a.quader((0.36, 0.1, 2.4), 'rune', T(sx * 2.95, -0.52, 1.6), fase=0.02, grav=dict(b=0.4, h=2.35, z=0.02))
kissen(a, 1.4, 0.4, 0.2, T(-2.9, -0.6, 1.0)); kissen(a, 1.4, 0.4, 0.18, T(2.9, -0.6, 1.0)); krone(a, False, 1)

# Säule im Hof: Deckung, oben Eiskrone mit blauem Feuer
a = Bau('AR2_Saeule', 17, dichte=1.2); a.dreh([(1.42, -0.1), (1.40, 0.16), (1.28, 0.24), (0, 0.24)], 'marmor', 8, rau=0.01); a.dreh([(1.15, 0.22), (1.12, 1.05), (0, 1.05)], 'lapis', 8)
for i in range(8): w = tau * (i + 0.5) / 8; a.lage = T(math.cos(w) * 1.055, math.sin(w) * 1.055, 0.28, w + pi / 2); a.quader((0.62, 0.05, 0.68), 'sockel_f', T(0, 0, 0.02), fase=0.02, grav=dict(b=0.62, h=0.66, z=0.01)); a.lage = M.Identity(4)
a.dreh([(1.2, 1.02), (1.24, 1.1), (1.2, 1.2), (0.98, 1.26), (0.92, 1.36), (0.86, 1.42)], 'gold', 24); riefe = lambda i: 1.0 if i % 2 else 0.90; a.dreh([(0.80, 1.38), (0.74, 2.6)], 'marmor', 32, kante=riefe); a.dreh([(0.80, 2.56), (0.86, 2.62), (0.86, 2.78), (0.80, 2.84)], 'gold', 24); a.dreh([(0.76, 2.8), (0.74, 4.0)], 'lapis', 24)
for i in range(6): w = tau * i / 6; a.lage = T(math.cos(w) * 0.735, math.sin(w) * 0.735, 2.86, w + pi / 2); a.quader((0.34, 0.05, 1.1), 'rune', None, fase=0.015, grav=dict(b=0.36, h=1.08, z=0.0, uv=(0, 0.08, 1, 0.60))); a.lage = M.Identity(4)
a.dreh([(0.80, 3.96), (0.86, 4.02), (0.86, 4.18), (0.80, 4.24)], 'gold', 24); a.dreh([(0.74, 4.2), (0.68, 5.7)], 'marmor', 32, kante=riefe); a.dreh([(0.72, 5.66), (0.80, 5.74), (0.80, 5.86), (1.0, 6.1), (1.24, 6.32), (1.26, 6.5), (1.05, 6.52), (0.9, 6.42), (0, 6.36)], 'silber', 20); a.dreh([(1.24, 6.38), (1.31, 6.44), (1.24, 6.52)], 'gold', 20)
for i in range(10): w = tau * i / 10; a.kristall(0.17, 1.0 if i % 2 else 0.72, 'eis', T(math.cos(w) * 1.08, math.sin(w) * 1.08, 6.4, 0, -math.sin(w) * 0.28, math.cos(w) * 0.28), 5, spitze=0.5)
a.zapfen((-0.9, -0.85, 6.2), (0.9, -0.85, 6.2), 6, 'eis', (0.2, 0.7), 0.05); a.zapfen((0.9, 0.85, 6.2), (-0.9, 0.85, 6.2), 6, 'eis', (0.2, 0.7), 0.05); a.zapfen((1.16, -0.4, 6.25), (1.16, 0.5, 6.25), 3, 'eis', (0.2, 0.6), 0.05); a.zapfen((-1.16, -0.4, 6.25), (-1.16, 0.5, 6.25), 3, 'eis', (0.2, 0.6), 0.05)
for w, r, h, n in ((0.5, 0.26, 1.9, 0.20), (0.95, 0.18, 1.25, 0.45), (0.15, 0.2, 1.4, 0.35), (2.6, 0.24, 1.6, 0.25), (3.0, 0.16, 1.0, 0.5), (4.5, 0.22, 1.5, 0.28), (4.95, 0.15, 0.95, 0.5)): a.kristall(r, h, 'eis', T(math.cos(w) * 1.15, math.sin(w) * 1.15, 0.05, 0, -math.sin(w) * n, math.cos(w) * n), 6)
for w in (0.55, 2.7, 4.6): a.fels((1.1, 0.8, 0.4), 'schnee', T(math.cos(w) * 1.4, math.sin(w) * 1.4, -0.05, w), rau=0.12, schnitte=0)

# Thron des Frostriesen: Podest, Sitz, Lehne mit Flocke, dahinter ein Fächer aus Eis
a = Bau('AR2_Thron', 21, dichte=0.95, rueck=0.4)
for i, (r, h) in enumerate(((4.9, 0.24), (4.2, 0.48), (3.5, 0.72))): a.dreh([(r, h - 0.34), (r, h - 0.05), (r - 0.05, h), (0, h)], 'marmor' if i != 1 else 'lapis', 26, T(0, -0.1, 0), bogen=(pi, tau), streck=0.95); a.dreh([(r + 0.012, h - 0.17), (r + 0.03, h - 0.12), (r + 0.012, h - 0.07)], 'gold', 26, T(0, -0.1, 0), bogen=(pi, tau), streck=0.95)
a.quader((1.9, 4.75, 0.04), 'samt', T(0, -2.5, 0.72), fase=0.01); a.quader((3.0, 2.3, 0.9), 'marmor', T(0, -1.75, 0.70), fase=0.08, seg=2); a.quader((2.6, 0.14, 0.62), 'fries', T(0, -2.9, 0.84), fase=0.03, grav=dict(b=2.6 * 1.6, h=0.58, z=0.02)); a.quader((3.2, 2.5, 0.16), 'gold', T(0, -1.75, 1.56), fase=0.05); a.haube((2.3, 1.9, 0.30), 'samt', T(0, -1.75, 1.72))
for sx in (-1, 1):
    a.quader((0.55, 2.3, 1.15), 'silber', T(sx * 1.55, -1.75, 1.7), fase=0.09, seg=2); a.quader((0.7, 2.5, 0.2), 'gold', T(sx * 1.55, -1.78, 2.82), fase=0.06); a.fels((0.75, 0.75, 0.75), 'eisglut', T(sx * 1.55, -2.7, 3.0), fein=2, rau=0.0, schnitte=9); kristalle(a, [(sx * 1.55, -2.95, 0.7, 0.18, 1.15, 0.25, sx * 0.1), (sx * 1.85, -2.7, 0.7, 0.14, 0.85, 0.2, sx * 0.4)])
    a.rohr([(sx * 1.45, -0.72, 1.6), (sx * 1.45, -0.72, 7.4)], 0.24, 'silber', 8, spitz=False); [a.dreh([(0.3, z), (0.34, z + 0.08), (0.3, z + 0.16)], 'gold', 10, T(sx * 1.45, -0.72, 0)) for z in (3.0, 5.0, 7.2)]; a.kristall(0.3, 1.7, 'eisglut', T(sx * 1.45, -0.72, 7.35), 6, spitze=0.6)
a.quader((2.7, 0.34, 6.0), 'lapis', T(0, -0.62, 1.6), fase=0.05); a.fein = 1.4; a.scheibe([(-1.1, 4.6), (1.1, 4.6), (1.1, 6.8), (-1.1, 6.8)], -0.815, 'sockel_f'); a.quader((1.6, 0.16, 2.2), 'samt', T(0, -0.86, 2.0), fase=0.07, seg=2); a.fein = 1.0; a.leiste(spitzbogen(1.3, 1.6, 6.9, 8.6, 8), [(0.0, -0.5), (0.0, -1.0), (0.24, -1.0), (0.24, -0.5)], 'gold'); a.scheibe(spitzbogen(1.3, 7.2, 7.2, 8.5, 8), -0.7, 'lapis'); a.kristall(0.34, 1.9, 'eisglut', T(0, -0.72, 8.7), 8, spitze=0.6)
a.fein = 0.55
for i in range(23):   # Fächer
    t = i / 22 * 2 - 1; w = t * 1.42; l = (9.6 - 3.4 * abs(t) ** 1.5) * (1.0 if i % 2 == 0 else 0.76) * a.r.uniform(0.93, 1.06); r = 0.50 - 0.12 * abs(t); a.kristall(r, l, 'eis' if i % 2 == 0 else 'eisfall', T(t * 2.6, -0.28 - (0.0 if i % 2 == 0 else 0.22), 0.3, 0, 0.0, w * 0.82) @ M.Diagonal((1, 0.62, 1, 1)), 6, spitze=0.34, fuss=0.55)
a.fein = 0.7
for sx in (-1, 1): kristalle(a, [(sx * 3.7, -0.9, 0.0, 0.42, 2.8, 0.1, sx * 0.28), (sx * 4.4, -0.8, 0.0, 0.32, 1.9, 0.15, sx * 0.55), (sx * 3.2, -1.3, 0.2, 0.26, 1.6, 0.25, sx * 0.1), (sx * 4.0, -1.6, 0.0, 0.2, 1.0, 0.35, sx * 0.35)]); kissen(a, 1.8, 1.0, 0.3, T(sx * 4.1, -1.2, 0.0))

# Laternenkette zwischen Säule und Mauer (Länge 1, wird gestreckt)
a = Bau('AR2_Kette', 25, dichte=1.2, haengt=6.42); L_ = 9.0; ka = lambda x: 0.10 * ((x / (L_ / 2)) ** 2 - 1) * 9; W = [(L_ * (i / 18 - 0.5), 0, ka(L_ * (i / 18 - 0.5))) for i in range(19)]; a.rohr(W, 0.035, 'gold', 5)
for i, x in enumerate((-3.4, -2.3, -1.15, 0, 1.15, 2.3, 3.4)):
    z = ka(x); g = 0.85 + 0.25 * (i % 2)
    if i % 2: a.quader((0.03, 0.03, 0.3), 'gold', T(x, 0, z - 0.3), fase=0); a.quader((0.26, 0.26, 0.05), 'gold', T(x, 0, z - 0.34), fase=0.01); a.quader((0.19, 0.19, 0.32), 'laterne', T(x, 0, z - 0.66), fase=0.03); a.quader((0.26, 0.26, 0.05), 'gold', T(x, 0, z - 0.70), fase=0.01)
    else: a.kristall(0.10 * g, 0.75 * g, 'eisglut', T(x, 0, z - 0.02, 0, pi), 6, spitze=0.7)
a.zapfen((-4.2, 0, -0.1), (-1.8, 0, -0.72), 4, 'eis', (0.12, 0.35), 0.03); a.zapfen((1.8, 0, -0.72), (4.2, 0, -0.1), 4, 'eis', (0.12, 0.35), 0.03)

# Feuerbecken: goldene Schale auf Eisblüte
a = Bau('AR2_Becken', 29, dichte=1.1); a.dreh([(0.85, -0.05), (0.82, 0.16), (0.6, 0.24), (0.34, 0.34), (0.26, 0.6), (0.36, 0.78), (0.3, 0.86)], 'marmor', 12); a.dreh([(0.28, 0.82), (0.55, 0.92), (0.85, 1.12), (0.98, 1.36), (1.04, 1.40), (1.0, 1.44), (0.88, 1.36), (0.7, 1.24), (0, 1.18)], 'gold', 20); [a.kristall(0.14, 0.75, 'eis', T(math.cos(w) * 0.55, math.sin(w) * 0.55, 0.2, 0, -math.sin(w) * 0.5, math.cos(w) * 0.5), 5) for w in (tau * i / 8 for i in range(8))]
for i in range(7): w = a.r.random() * tau; d = a.r.random() * 0.45; a.rohr([(math.cos(w) * d - 0.35, math.sin(w) * d, 1.28), (math.cos(w) * d + 0.35, math.sin(w) * d + 0.2, 1.37)], 0.07, 'kohle', 5)

# Kristallgruppe am Rand
a = Bau('AR2_Kristall', 33); kristalle(a, [(0, 0, -0.1, 0.5, 3.6, 0.05, 0.05), (-0.75, -0.1, -0.1, 0.36, 2.5, 0.1, -0.3), (0.7, -0.15, -0.1, 0.34, 2.2, 0.12, 0.34), (0.2, -0.65, -0.1, 0.26, 1.5, 0.45, 0.1), (-0.45, -0.6, -0.1, 0.2, 1.1, 0.5, -0.25), (1.15, -0.4, -0.1, 0.18, 0.9, 0.35, 0.6), (-1.25, -0.3, -0.1, 0.2, 1.1, 0.25, -0.6), (0.3, 0.5, -0.1, 0.32, 2.4, -0.25, 0.15)]); kristalle(a, [(0.45, -0.35, 0, 0.16, 1.9, 0.2, 0.2), (-0.3, -0.35, 0, 0.14, 1.6, 0.25, -0.12)], 'eisglut'); a.haube((3.4, 2.2, 0.4), 'schnee', T(0, -0.1, -0.05))

# Minentor: die Schaufassade ist aufgebrochen, dahinter steckt der alte Stollen (Tor, Bogen und Schienen setzt das Spiel davor). Eigener Baukasten a2_mine.glb: python3 a2.py mine
if WAS.startswith('mine'):
    BAUTEN.clear()
    stoff('holz', [(0, '3a2414'), (0.5, '6e4a2a'), (1, 'a47a4c')], 1.6, stueck=0.18, kante=('d8b888', 0.6), fuge=('140a04', 0.85), relief=0.6, tiefe=0.05, streck=(5, 5, 0.6), belag=('b8cce6', 'ffffff', 0.22, 0.4))
    stoff('brocken', MAR, 1.1, ader=('7488ac', 0.03, 0.5, 0.9), **{**st, 'stueck': 0.35, 'relief': 0.8, 'tiefe': 0.09})
    stoff('fels', [(0, '2c3a5a'), (0.4, '4c6288'), (0.75, '7c96bc'), (1, 'b8cce4')], 1.0, **{**st, 'relief': 0.9, 'tiefe': 0.12})
    a = Bau('AR2_Mine', 47, rueck=0.3, dichte=1.15); R_ = a.r
    LOCH = [(-2.62, 0.0), (-2.78, 0.7), (-2.60, 1.35), (-2.86, 2.1), (-2.66, 2.9), (-2.44, 3.6), (-1.95, 4.05), (-1.42, 4.62), (-0.75, 4.55), (-0.2, 5.0), (0.45, 4.72), (1.05, 4.86), (1.5, 4.35), (2.12, 4.1), (2.40, 3.45), (2.72, 2.8), (2.58, 2.0), (2.82, 1.3), (2.62, 0.6), (2.66, 0.0)]
    a.scheibe([(-BREIT / 2, 0.0), *LOCH, (BREIT / 2, 0.0), (BREIT / 2, HOCH + 0.02), (-BREIT / 2, HOCH + 0.02)], -0.42, 'wand')
    for sx in (-1, 1):   # Sockel nur noch links und rechts
        a.quader((1.05, 1.12, 0.28), 'marmor', T(sx * 3.32, -0.56, -0.1), fase=0.05, seg=2); a.quader((1.0, 0.86, 0.72), 'fries', T(sx * 3.34, -0.43, 0.16), fase=0.03, grav=dict(b=BREIT, h=0.62, z=0.05)); a.quader((0.92, 0.96, 0.14), 'marmor', T(sx * 3.38, -0.48, 0.88), fase=0.04, seg=2)
        a.quader((0.46, 0.16, 3.0), 'lapis', T(sx * 3.40, -0.45, 1.5), fase=0.04); a.quader((0.30, 0.1, 2.5), 'rune', T(sx * 3.40, -0.54, 1.7), fase=0.02, grav=dict(b=0.34, h=2.45, z=0.02)); a.quader((0.66, 0.36, 0.2), 'gold', T(sx * 3.40, -0.5, 4.5), fase=0.05)
    # Bruchkante: verkantete Quader, dahinter der Hals aus Fels bis in den Stollen
    W = kurve([(x, 0, z) for x, z in LOCH], 3); N_ = len(W)
    for i in range(0, N_, 2):
        x, _, z = W[i]; x1, _, z1 = W[min(i + 1, N_ - 1)]; w = math.atan2(z1 - z, x1 - x); nx, nz = -math.sin(w), math.cos(w); d = R_.uniform(0.02, 0.2); g = (R_.uniform(0.42, 0.72), R_.uniform(0.5, 0.8), R_.uniform(0.30, 0.46))
        a.quader(g, 'brocken', T(x + nx * d, -0.36 + R_.uniform(-0.10, 0.12), max(0.0, z + nz * d - 0.16), R_.uniform(-0.18, 0.18), R_.uniform(-0.14, 0.14), -w + R_.uniform(-0.3, 0.3)), fase=0.05, rau=0.05, teil=1)
    for y, gr, rr in ((0.05, 0.95, 0.38), (0.75, 1.15, 0.5), (1.5, 1.25, 0.6)):
        for i in range(1, N_, 3): x, _, z = W[i]; l = math.hypot(x, z - 1.6) or 1; a.fels((gr * R_.uniform(0.85, 1.25), 1.0, gr * R_.uniform(0.8, 1.2)), 'fels', T(x + x / l * rr, y + R_.uniform(-0.12, 0.12), z + (z - 1.6) / l * rr - 0.35, R_.random() * 6), fein=2, rau=0.32, schnitte=6)
    # Eis bricht aus der Wand: Kristalle links, rechts und über dem Loch, Zapfen am Rand, leuchtende Risse im Stein
    kristalle(a, [(-3.05, -0.75, 0.0, 0.30, 2.1, 0.22, -0.16), (-2.75, -1.0, 0.0, 0.20, 1.25, 0.42, 0.05), (-3.45, -0.95, 0.0, 0.18, 1.0, 0.35, -0.4), (3.1, -0.8, 0.0, 0.27, 1.7, 0.25, 0.2), (2.8, -1.05, 0.0, 0.17, 0.95, 0.5, -0.05), (3.5, -0.95, 0.0, 0.2, 1.2, 0.3, 0.42)]); kristalle(a, [(-2.95, -1.05, 0.0, 0.13, 0.85, 0.5, -0.25), (3.0, -1.1, 0.0, 0.12, 0.7, 0.5, 0.3)], 'eisglut')
    kristalle(a, [(-2.05, -0.5, 4.15, 0.17, 0.95, 0.75, -0.75), (-1.35, -0.5, 4.75, 0.21, 1.15, 0.8, -0.35), (-0.45, -0.52, 5.0, 0.15, 0.8, 0.9, -0.1), (0.55, -0.5, 4.95, 0.22, 1.2, 0.75, 0.2), (1.45, -0.5, 4.6, 0.16, 0.9, 0.8, 0.55), (2.25, -0.5, 3.95, 0.18, 1.0, 0.7, 0.85)]); kristalle(a, [(-0.9, -0.52, 4.75, 0.11, 0.7, 0.95, -0.2), (1.05, -0.52, 4.9, 0.12, 0.75, 0.9, 0.35)], 'eisglut')
    for p, q, n, l in (((-2.3, -0.55, 3.75), (-1.3, -0.6, 4.65), 6, 0.8), ((-1.2, -0.6, 4.62), (0.0, -0.6, 4.85), 7, 1.0), ((0.1, -0.6, 4.85), (1.3, -0.6, 4.72), 7, 0.9), ((1.4, -0.6, 4.45), (2.3, -0.55, 3.7), 6, 0.7)): a.zapfen(p, q, n, 'eis', (0.25, l), 0.065)
    for P in ([(-2.75, 2.5), (-3.05, 2.9), (-2.95, 3.5), (-3.3, 4.1), (-3.2, 4.9)], [(-1.7, 4.45), (-1.95, 5.0), (-1.7, 5.4), (-2.1, 5.95)], [(0.2, 5.05), (0.05, 5.4), (0.35, 5.7), (0.2, 6.0)], [(1.8, 4.3), (2.2, 4.8), (2.1, 5.3), (2.6, 5.9)], [(2.75, 2.4), (3.1, 2.7), (3.0, 3.3), (3.45, 3.7)], [(-2.95, 3.5), (-2.6, 4.1), (-2.7, 4.6)], [(2.2, 4.8), (2.75, 5.0), (2.95, 5.4)]): Q = kurve([(x, -0.44, z) for x, z in P], 3); a.rohr(Q, lauf([0.055, 0.04, 0.012], len(Q)), 'eisglut', 5, flach=0.6)
    # Grubenholz: schräge Stützen, Querbalken mit Zapfen und Klammern, darüber die Zunfttafel mit gekreuzten Hacken
    for sx in (-1, 1): a.quader((0.34, 0.34, 4.9), 'holz', T(sx * 3.12, -0.92, -0.05, 0, 0, -sx * 0.10), fase=0.05, rau=0.02); a.quader((0.46, 0.46, 0.16), 'silber', T(sx * 2.72, -0.92, 4.0, 0, 0, -sx * 0.10), fase=0.04); a.quader((0.24, 0.24, 1.5), 'holz', T(sx * 2.35, -0.96, 3.75, 0, 0, sx * 0.85), fase=0.04)
    a.quader((6.3, 0.40, 0.42), 'holz', T(0.03, -0.96, 4.72, 0, 0, 0.012), fase=0.06, rau=0.02); [a.quader((0.14, 0.48, 0.52), 'silber', T(x, -0.96, 4.68), fase=0.03) for x in (-2.35, -0.95, 0.95, 2.35)]; kissen(a, 6.0, 0.42, 0.18, T(0, -0.96, 5.12))
    a.lage = T(0, -1.12, 5.02, 0, -0.10); a.platte([(-0.95, -0.55), (0.95, -0.55), (1.05, 0.25), (0.0, 0.72), (-1.05, 0.25)], 0.0, 0.14, 'holz', T(0, 0.0, 0.62, 0, pi / 2), fase=0.04, unten=True)
    for sx in (-1, 1): L_ = T(0, -0.21, 0.62, 0, 0, sx * 0.75); a.rohr([(0, 0, -0.80), (0, 0, 0.60)], 0.05, 'holz', 7, L_, spitz=False); a.rohr(kurve([(-0.40, 0, 0.44), (-0.2, 0, 0.53), (0, 0, 0.55), (0.2, 0, 0.53), (0.40, 0, 0.44)], 4), lauf([0.012, 0.055, 0.085, 0.055, 0.012], 17), 'silber', 6, L_)
    a.kristall(0.10, 0.34, 'eisglut', T(0, -0.30, 0.46, 0, 0), 6, spitze=0.5); a.leiste([(-0.95, 0.07), (0.95, 0.07), (1.05, 0.87), (0.0, 1.34), (-1.05, 0.87)], [(0.0, -0.10), (0.0, -0.20), (0.07, -0.20), (0.07, -0.10)], 'silber', zu_=True); a.lage = M.Identity(4)
    # Schutt und Schnee am Boden
    for x, y, g in ((-2.3, -1.25, 0.5), (-3.3, -1.5, 0.62), (2.45, -1.35, 0.55), (3.35, -1.45, 0.45), (-2.75, -1.75, 0.3), (2.9, -1.85, 0.28)): a.quader((g * 1.2, g, g * 0.75), 'brocken', T(x, y, -0.06, R_.random() * 6, R_.uniform(-0.25, 0.25), R_.uniform(-0.2, 0.2)), fase=0.05, rau=0.05, teil=1)
    kissen(a, 1.6, 1.0, 0.34, T(-3.05, -1.05, -0.02)); kissen(a, 1.5, 0.9, 0.30, T(3.1, -1.05, -0.02)); krone(a, False, 2)

for b in BAUTEN: b.netz()
zaehle()
if WAS == 'mine': B_ = backe('AR2M', int(os.environ.get('BILD', '2048')), rand=4); ausgabe('AR2M', B_, 'a2_mine')
elif WAS.endswith('schau'):
    licht(3.0, ('a8c0e8', 0.9)); NUR = os.environ.get('NUR'); bogenfoto(f'{ZIEL}/a2_schau.jpg', NUR.split(',') if NUR else None, spalten=int(os.environ.get('SP', '3')), b=int(os.environ.get('B', '1500')), h=int(os.environ.get('H', '1000')))
else: K_ = int(os.environ.get('BILD', '4096')); B_ = backe('AR2', K_, rand=K_ // 512); ausgabe('AR2', B_, 'a2')   # PC 4096, Quest 2048 (ausgabe verkleinert)
