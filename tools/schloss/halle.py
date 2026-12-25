# Bausatz „Zentralbibliothek“ (HB_…): runde Halle als 24-Eck (Abstand der Wandflächen zur Mitte A = 13 m), Erdgeschoss und Empore je 4,62 m, darüber die Glaskuppel.
# Wandstücke: Ursprung unten in der Mitte der Wandfläche, Schauseite nach -y (zur Hallenmitte). Bogenstücke (Boden, Treppe, Kuppelringe): Ursprung in der Hallenmitte, Mitte des Stücks in +y.
import fein
from fein import *
# Feinheit je Baustein (PC, Brille); was hoch oben hängt, darf gröber sein
FEINHEIT = dict(Saeule=(0.76, 0.4), Stufe_L=(0.62, 0.36), Stufe_R=(0.62, 0.36), Gelaender=(0.66, 0.38), Balkon=(0.6, 0.38), Pfosten=(0.8, 0.45), Regal=(0.8, 0.42), Regal_B=(0.8, 0.42), Kranz=(0.6, 0.38), Rippe=(0.6, 0.5), Ring1=(0.6, 0.4), Ring2=(0.6, 0.4), Ring3=(0.6, 0.4), Auge=(0.7, 0.45), Kamin=(0.9, 0.5), Empore=(0.7, 0.4))
_bau_init = Bau.__init__
def bau_init(s, name, *a, **k): fein.stufe(*FEINHEIT.get(name[3:], (0.75, 0.42))); _bau_init(s, name, *a, **k)
Bau.__init__ = bau_init; PC = not fein.MOBIL; NB = 18 if PC else 10   # NB: Ecken je Bogenhälfte
A, HS, N = 13.0, 4.62, 24; TA = math.tan(pi / N); W = 2 * A * TA; EC = A / math.cos(pi / N); GI = 9.8   # GI: Innenkante der Empore
for f in (eiche, eiche_q, schnitz, schnitz_h, fries, tapete, gold, eisen, stein, stein_f, stein_h, dunkel, deckenstern, wappen, ring, samt, lampe, papier, boden_stoffe): f()
# ---- Bilder der Halle: Bücher, Boden, Sternkarte
B1, B2 = buecherbild(11), buecherbild(23)
for i, (F, H_, L) in enumerate((B1, B2)): stoff(f'buch{i}', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0), fuge=('060302', 0.75), fugenweite=0.2, relief=0.6, tiefe=0.012, gemaelde=dict(farbe=buntbild(f'f_buch{i}', F), hoehe=bild(f'h_buch{i}', H_), tiefe=1.3))
def sektorbild(b=640, h=1600):   # Boden der Halle von r = 4,5 (unten) bis 13,4 m (oben), ein Zwölftel-Doppelstrahl je 15°
    r = np.linspace(13.4, 4.5, h, dtype=np.float32)[:, None].repeat(b, 1); u = (np.arange(b, dtype=np.float32) + 0.5)[None].repeat(h, 0) / b - 0.5; x = u * 2 * r * TA; C = lambda c: np.array(hexrgb(c), np.float32) / 255; F = np.zeros((h, b, 3), np.float32); H_ = np.ones((h, b), np.float32)
    n1 = rausch2(h, b, 80, 12, 2); n2 = rausch2(h, b, 10, 100, 3); n3 = rausch2(h, b, 50, 120, 4); rs = np.random.RandomState(8)
    def holz(k, m, a, c): t = np.clip(0.15 + 0.55 * rs.rand(8192)[(k.astype(int)) % 8192] + 0.35 * (m - 0.5) + 0.15 * (n3 - 0.5), 0, 1)[..., None]; return C(a) + (C(c) - C(a)) * t
    k = np.floor((u + 0.5) * 6); q = (u + 0.5) * 6 % 1; ab1 = np.minimum(q, 1 - q) * 2 * r * TA / 6; l = np.floor((r + (k % 2) * 0.9) / 1.8); q2 = ((r + (k % 2) * 0.9) / 1.8) % 1 * 1.8; ab1 = np.minimum(ab1, np.minimum(q2, 1.8 - q2)); radial = holz(k * 31 + l * 97, n1, '4a2912', 'a06c3c')
    k2 = np.floor(r / 0.16); q = r / 0.16 % 1; ab2 = np.minimum(q, 1 - q) * 0.16; o = k2 % 3 / 3 * 1.4; q3 = ((x + o + 4) / 1.4) % 1 * 1.4; l2 = np.floor((x + o + 4) / 1.4); ab2 = np.minimum(ab2, np.minimum(q3, 1.4 - q3)); quer = holz(k2 * 53 + l2 * 211, n2, '3e220f', '8a5a30')
    M_ = (r > 9.8); F = np.where(M_[..., None], quer, radial); ab = np.where(M_, ab2, ab1)
    def lege(m, farbe, ton=None): nonlocal F, ab; F = np.where(m[..., None], C(farbe) * (0.82 + 0.36 * n3[..., None]) if ton is None else ton, F); ab = np.where(m, 1, ab)
    t = np.clip((r - 5.35) / 3.6, 0, 1); br = 0.30 * np.sin(np.pi * t ** 0.8); s1 = (np.abs(x) < br) & (t > 0) & (t < 1); lege(s1, 'c9ae78'); lege(s1 & (np.abs(x) < br - 0.05) & (x < 0), '8c6a3a'); lege(s1 & (np.abs(np.abs(x) - br + 0.02) < 0.02), '2c1408'); lege((np.abs(x) < 0.012) & s1, '2c1408')
    for a, b_, c in ((4.4, 5.10, '1b2c55'), (9.14, 9.80, '1b2c55')): lege((r > a) & (r < b_), c); [lege(np.abs(r - e) < 0.028, 'd9ac50') for e in (a + 0.07, b_ - 0.05)]; m = (a + b_) / 2 + 0.01; v = np.abs(((u + 0.5) * (2 if a < 5 else 4)) % 1 - 0.5) * 2; g = 2 * r * TA / (2 if a < 5 else 4) * 0.5; dx, dy = (1 - v) * g, np.abs(r - m); w = np.arctan2(dy, dx + 1e-6); st = 0.07 + 0.10 * np.abs(np.cos(w * 4)) ** 3; lege(np.hypot(dx, dy) < st, 'ecc66a'); lege((np.hypot(v * g, dy) < 0.05), 'e8d8a8')
    lege(np.abs(r - 12.55) < 0.05, 'c9ae78'); fug = np.clip(ab / 0.010, 0, 1); F = F * (0.30 + 0.70 * fug[..., None]); return np.clip(F, 0, 1), fug * (0.85 + 0.15 * n3)
def sternkarte(px=2048):   # Medaillon unter dem Globus: Mosaik mit Tierkreis aus Runen, Sternbildern und Windrose
    q = Z.Blatt(px, px, 2); d = Z.Blatt(px, px, 2); r = random.Random(12)
    for a, b in ((0.485, 0.012), (0.405, 0.006), (0.395, 0.003), (0.205, 0.006)): q.kreis(0.5, 0.5, a, b)
    for i in range(12): w = tau * i / 12; q.linie([(0.5 + 0.405 * math.cos(w), 0.5 + 0.405 * math.sin(w)), (0.5 + 0.48 * math.cos(w), 0.5 + 0.48 * math.sin(w))], 0.004); w += tau / 24; Z.rune(q, i * 3 + 1, 0.5 + 0.443 * math.cos(w), 0.5 + 0.443 * math.sin(w), 0.055, 0.0065, dreh=w + pi / 2); [q.kreis(0.5 + 0.443 * math.cos(w + s * 0.18), 0.5 + 0.443 * math.sin(w + s * 0.18), 0.005) for s in (-1, 1)]
    for i in range(9):   # Sternbilder als Linienzüge
        w0 = tau * i / 9 + 0.2; P = []; p = 0.24
        for j in range(r.randint(4, 6)): P.append((0.5 + (p + r.uniform(0, 0.12)) * math.cos(w0 + j * 0.10 + r.uniform(-0.04, 0.04)), 0.5 + (p + r.uniform(0, 0.12)) * math.sin(w0 + j * 0.10 + r.uniform(-0.04, 0.04))))
        q.linie(P, 0.0016); [q.kreis(x, y, r.uniform(0.004, 0.008)) for x, y in P]
    for _ in range(260): w = r.random() * tau; p = math.sqrt(r.uniform(0.21 ** 2, 0.39 ** 2)); q.kreis(0.5 + p * math.cos(w), 0.5 + p * math.sin(w), r.uniform(0.0009, 0.0026))
    for k in range(16):
        w = tau * k / 16; l = 0.200 if k % 4 == 0 else 0.165 if k % 2 == 0 else 0.12; b = 0.05
        for z, sx in ((q, 1), (d, -1)): z.flaeche([(0.5 + l * math.cos(w), 0.5 + l * math.sin(w)), (0.5 + b * math.cos(w + sx * pi / 16), 0.5 + b * math.sin(w + sx * pi / 16)), (0.5, 0.5)])
    a, b = q.feld(0.8)[..., None], d.feld(0.8)[..., None]; y, x = np.mgrid[0:px, 0:px].astype(np.float32) / px - 0.5; rr = np.hypot(x, y); C = lambda h: np.array(hexrgb(h), np.float32) / 255; w = np.arctan2(y, x)
    k1 = np.floor(rr * 90); k2 = np.floor((w / tau + 0.5) * np.maximum(6, np.round(k1 * 6.28)) + (k1 % 2) * 0.5); ton = np.random.RandomState(4).rand(9973)[(k1 * 71 + k2 * 131).astype(int) % 9973]; f1 = np.abs(rr * 90 % 1 - 0.5) * 2; f2 = np.abs(((w / tau + 0.5) * np.maximum(6, np.round(k1 * 6.28)) + (k1 % 2) * 0.5) % 1 - 0.5) * 2; fug = np.clip((1 - np.maximum(f1, f2)) / 0.16, 0, 1)
    n = rausch2(px, px, 8, 8, 5); F = (C('0f1f49') + (C('2a4a92') - C('0f1f49')) * np.clip(0.5 * ton + 0.7 * n - 0.15, 0, 1)[..., None]); F = np.where((rr > 0.405)[..., None], F * 0.62 + C('2a1230') * 0.38, F); F = F * (1 - b) + C('8f6a34') * b; F = F * (1 - a) + (C('f0cd78') * (0.86 + 0.2 * ton[..., None])) * a; F = F * (0.45 + 0.55 * np.maximum(fug[..., None], a * 0.8)); return np.clip(F, 0, 1), fug * (0.8 + 0.2 * ton) + a[..., 0] * 0.2
F, H_ = sektorbild(); stoff('sektor', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0), fuge=('0c0602', 0.2), relief=0.5, tiefe=0.012, gemaelde=dict(farbe=buntbild('f_sekt', F), hoehe=bild('h_sekt', H_), tiefe=1.4, rand='EXTEND'))
F, H_ = sternkarte(); stoff('karte', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0), fuge=('0c0602', 0.2), relief=0.45, tiefe=0.01, gemaelde=dict(farbe=buntbild('f_kart', F), hoehe=bild('h_kart', H_), tiefe=1.4, rand='EXTEND'))
SCHARF.update(buch0=1.25, buch1=1.25, karte=1.0, sektor=1.0, wappen=1.3, tapete=0.8, eiche=0.85, eiche_q=0.85, stein=0.85, samt=0.7)

def lichteck(r0, r1, z0, z1, n=70, saat=4): r = random.Random(saat); return [(p * math.cos(w), p * math.sin(w), r.uniform(z0, z1)) for p, w in ((r.uniform(r0, r1), r.random() * tau) for _ in range(n))]
def kasten(a, x0, x1, y0, y1, z0, z1, mat, **k): return a.quader((x1 - x0, y1 - y0, z1 - z0), mat, T((x0 + x1) / 2, (y0 + y1) / 2, z0), **k)
def buecher(a, z, nr, liste, x_, y0, reihe, luecke=None):   # eine Reihe Bücher auf Höhe z; am PC hat jedes einen runden Rücken, für die Brille werden Serien gleicher Höhe ein Block
    if PC:
        for r_, p, q_, h in liste:
            if r_ != reihe or luecke and q_ - 1.36 > luecke[0] and p - 1.36 < luecke[1]: continue
            y = y0 + a.r.uniform(0.004, 0.034); bz = q_ - p; w = min(0.011, bz * 0.24); m = 4; b = bmesh.new(); l = b.loops.layers.uv.new('G'); K_ = [(p + bz * (0.5 - 0.5 * math.cos(pi * i / m)), y - w * math.sin(pi * i / m) + w) for i in range(m + 1)]; U = lambda s, t: (min(max(s, p + 0.003), q_ - 0.003) / 2.72, 1 - (reihe + 1) / 8 + min(max(t, 0), h) / 0.355 / 8)
            u, o = [b.verts.new((s - 1.36, v, z)) for s, v in K_], [b.verts.new((s - 1.36, v, z + h)) for s, v in K_]; hl, hr = b.verts.new((p - 1.36, y0 + 0.24, z + h)), b.verts.new((q_ - 1.36, y0 + 0.24, z + h)); ul, ur = b.verts.new((p - 1.36, y0 + 0.24, z)), b.verts.new((q_ - 1.36, y0 + 0.24, z))
            F_ = [b.faces.new((u[i], u[i + 1], o[i + 1], o[i])) for i in range(m)] + [b.faces.new(o + [hr, hl]), b.faces.new((ul, u[0], o[0], hl)), b.faces.new((u[-1], ur, hr, o[-1]))]
            for g in F_:
                for c in g.loops: c[l].uv = U(c.vert.co.x + 1.36, c.vert.co.z - z)
            a.nimm(b, f'buch{nr}', None, a.r.random())
        return
    B = [(p, q, h) for (r, p, q, h) in liste if r == reihe]; M_ = []
    for p, q, h in B:
        if luecke and q - 1.36 > luecke[0] and p - 1.36 < luecke[1]: continue
        if M_ and abs(M_[-1][2] - h) < 1e-6 and p - M_[-1][1] < 0.003: M_[-1][1] = q
        else: M_.append([p, q, h])
    for p, q, h in M_:
        y = y0 + a.r.uniform(0, 0.035); b = bmesh.new(); l = b.loops.layers.uv.new('G'); P = [(p, 0), (q, 0), (q, h), (p, h)]; v = [b.verts.new((s - 1.36, y, z + t)) for s, t in P] + [b.verts.new((s - 1.36, y0 + 0.24, z + t)) for s, t in P]
        f = b.faces.new(v[:4]); [setattr(o[l], 'uv', (s / 2.72, 1 - (reihe + 1) / 8 + t / 0.355 / 8)) for o, (s, t) in zip(f.loops, P)]
        g = [b.faces.new((v[3], v[2], v[6], v[7]))]; g += [b.faces.new((v[0], v[3], v[7], v[4])), b.faces.new((v[1], v[5], v[6], v[2]))]
        for w in g:
            for o in w.loops: s, t = o.vert.co.x + 1.36, o.vert.co.z - z; o[l].uv = (min(max(s, p + 0.004), q - 0.004) / 2.72, 1 - (reihe + 1) / 8 + (t * 0.9 + 0.01) / 0.355 / 8)
        a.nimm(b, f'buch{nr}', None, a.r.random(), glatt=False)
def kopfgesims(a, z=3.98, wapp=True):
    a.quader((W, 0.16, 0.07), 'eiche_q', T(0, -0.08, z), fase=0.02); a.quader((W, 0.11, 0.24), 'fries', T(0, -0.055, z + 0.07), fase=0.0, grav=dict(b=1.72, h=0.24, z=0)); L = a.G[-6:]; a.quader((W, 0.02, 0.02), 'gold', T(0, -0.12, z + 0.075), fase=0); a.leiste([(-W / 2, z + 0.31), (W / 2, z + 0.31)], rundung([(0, 0), (0, -0.13), (0.022, -0.150), (0.045, -0.142), (0.058, -0.160), (0.10, -0.225), (0.16, -0.268), (0.185, -0.268), (0.195, -0.285), (0.235, -0.292), (0.262, -0.275), (HS - z - 0.31, -0.24), (HS - z - 0.31, 0)], 60, True, 20), 'eiche_q'); zahnschnitt(a, -W / 2, W / 2, -0.115, z + 0.262, 0.045, 0.048, 0.035, 'eiche') if PC else None
    if wapp: c = kreis(0.21, 0, z + 0.20, 40 if PC else 18); a.scheibe(c, -0.215, 'wappen'); a.leiste(c, rundung([(0.012, 0), (0.014, -0.205), (0.006, -0.236), (-0.012, -0.240), (-0.026, -0.226), (-0.028, -0.19)], 70, True, 24), 'gold', zu_=True); PC and perlen(a, [(0.232 * math.cos(tau * i / 34), -0.192, z + 0.20 + 0.232 * math.sin(tau * i / 34)) for i in range(34)], 0.011); [(schnecke(a, sx * 0.31, -0.125, z + 0.165, 0.085, sx, 'gold', 0.018, 1.6), blattwerk(a, (0, 0, 0), 0.24, 0.10, 'gold', T(sx * 0.36, -0.112, z + 0.17, 0, 0, sx * pi / 2 * 0.94), 0.3)) for sx in (-1, 1)]
def unterbau(a, fe=3): a.quader((W, 0.10, 0.72), 'eiche', T(0, -0.03, 0), fase=0); a.quader((W, 0.16, 0.14), 'eiche_q', T(0, -0.06, 0), fase=0.02); w = W / fe; [feld(a, -W / 2 + i * w + 0.10, -W / 2 + (i + 1) * w - 0.10, 0.18, 0.66, -0.08, br=0.04) for i in range(fe)]; a.quader((W, 0.26, 0.06), 'eiche_q', T(0, -0.05, 0.72), fase=0.02)
def seiten(a): [(a.quader((0.36, 0.08, 3.2), 'eiche', T(sx * 1.53, 0.0, 0.78), fase=0.012), a.quader((0.13, 0.03, 2.74), 'schnitz_h', T(sx * 1.44, -0.05, 0.98), fase=0.01, grav=dict(b=0.13, h=1.0, z=0)), pilaster(a, sx * 1.46), kasten(a, sx * 1.36 - 0.02, sx * 1.36 + 0.02, 0.03, 0.32, 0.78, 3.98, 'eiche', fase=0)) for sx in (-1, 1)]
def pilaster(a, x, b=0.105):   # Fuß und Kapitell der Regalwangen
    g = a.lage; a.lage = g @ T(x, 0, 0); a.leiste([(-b, 0.78), (b, 0.78)], rundung([(0, -0.03), (0, -0.082), (0.075, -0.082), (0.090, -0.074), (0.105, -0.078), (0.122, -0.062), (0.135, -0.066), (0.150, -0.045), (0.150, -0.03)], 60, True, 22), 'eiche_q'); a.leiste([(-b, 3.74), (b, 3.74)], rundung([(0, -0.03), (0, -0.052), (0.018, -0.066), (0.030, -0.054), (0.050, -0.054), (0.110, -0.098), (0.140, -0.108), (0.185, -0.108), (0.185, -0.03)], 60, True, 22), 'eiche_q'); a.leiste([(-b, 3.725), (b, 3.725)], [(0, -0.03), (0, -0.056), (0.010, -0.062), (0.020, -0.056), (0.020, -0.03)], 'gold')
    if PC: blattwerk(a, (0, -0.052, 3.56), 0.17, 0.12, 'gold', None, 0.35)
    a.lage = g
PI = 0.40
def regal(name, saat, nr, liste, nische):
    a = Bau(name, saat, vorn=1, winkel=35); unterbau(a); seiten(a); kasten(a, -1.36, 1.36, 0.31, 0.34, 0.75, 4.06, 'dunkel', fase=0); kasten(a, -1.40, 1.40, -0.02, 0.34, 3.985, 4.03, 'eiche_q', fase=0); L = (-0.56, 0.56) if nische else None
    kasten(a, -1.36, 1.36, 0.04, 0.32, 0.745, 0.779, 'eiche_q', fase=0)
    for k in range(8):
        z = 0.78 + k * PI; g = nische and k in (3, 4, 5)
        if k: [kasten(a, x0, x1, 0.0, 0.32, z - 0.035, z, 'eiche_q', fase=0.008) for x0, x1 in (((-1.36, -0.56), (0.56, 1.36)) if nische and k in (4, 5) else ((-1.36, 1.36),))]
        buecher(a, z, nr, liste, 0, 0.05, k, L if g else None)
    if nische:   # Bogennische in der Mitte für ein Schaustück
        bo = spitzbogen(0.50, 0.78 + 3 * PI, 2.65, 0.78 + 6 * PI - 0.05, 14 if PC else 7); a.leiste(bo, rundung([(0, 0.31), (0, -0.01), (0.012, -0.034), (0.030, -0.028), (0.046, -0.042), (0.070, -0.038), (0.090, -0.012), (0.09, 0.31)], 60, True, 20), 'eiche'); a.leiste(bo, rundung([(-0.004, 0.02), (-0.006, -0.036), (0.004, -0.047), (0.018, -0.044), (0.02, 0.0)], 70, True, 24), 'gold'); [kasten(a, sx * 0.58 - 0.02, sx * 0.58 + 0.02, 0.02, 0.32, 0.78 + 3 * PI, 0.78 + 6 * PI - 0.03, 'eiche', fase=0) for sx in (-1, 1)]; a.wandloch(bo, -0.6, 0.6, 0.78 + 3 * PI, 0.78 + 6 * PI, 0.03, 'eiche'); a.scheibe([(x * 0.98, z) for x, z in bo], 0.30, 'deckenstern', uv=(-0.8, 1.6, 0.8, 3.2))
    kopfgesims(a, wapp=not nische)
regal('HB_Regal', 1, 0, B1[2], False); regal('HB_Regal_B', 2, 1, B2[2], True)
# ---- Türwand der Halle und großes Portal
def torwand(name, saat, w, k, s, br, rune=False):
    a = Bau(name, saat, vorn=1); bo = spitzbogen(w, 0, k, s, NB); aus = [(x * (w + br * 0.8) / w, z if z < k else k + (z - k) * (s + br * 0.8 - k) / (s - k)) for x, z in bo]; a.wandloch(aus, -W / 2, W / 2, 0, 4.12 if rune else 3.98, 0.0, 'eiche'); bogenrahmen(a, bo, 0.0, br, 0.20, 'stein', tief=0.05)
    if rune: a.leiste(bo, [(0.012, 0.215), (0.012, 0.04), (0.06, 0.04)], 'stein'); a.leiste(bo, [(0.02, 0.255), (-0.125, 0.255), (-0.135, 0.245), (-0.135, 0.225), (-0.125, 0.215), (0.02, 0.215)], 'eiche')   # Laibung und Falz hinter den Torflügeln: kein Durchblick am Rand
    for sx in (-1, 1):
        x = sx * (w + br * 0.5); a.quader((br + 0.10, 0.34, 0.34), 'stein', T(x, -0.13, 0), fase=0.05); a.dreh([(0.088, 0.34), (0.094, 0.365), (0.086, 0.392), (0.070, 0.405), (0.078, 0.428), (0.066, 0.450), (0.060, 0.47)], 'stein', 10, T(x, -0.24, 0)); a.dreh([(0.060, 0.47), (0.057, k - 0.25)], 'stein', 36 if PC else 10, T(x, -0.24, 0), kante=(lambda w: 1 - 0.055 * max(0, math.cos(w * 12))) if PC else None, hart=True, eckig=True); a.dreh([(0.058, k - 0.25), (0.066, k - 0.21), (0.078, k - 0.13), (0.108, k - 0.06), (0.112, k)], 'stein', 10, T(x, -0.24, 0)); [blattwerk(a, (0, -0.062, k - 0.235), 0.20, 0.080, 'stein', T(x, -0.24, 0, wi), 0.65) for wi in ((-1.25, -0.62, 0, 0.62, 1.25) if PC else (-0.7, 0.7))]; a.quader((br + 0.08, 0.42, 0.09), 'stein', T(x, -0.17, k), fase=0.03); a.dreh([(0.075, 0), (0.085, 0.025), (0.075, 0.05)], 'gold', 10, T(x, -0.24, k - 0.27)); p = (W / 2 + w + br) / 2; b = W / 2 - w - br
        x0_, x1_ = sorted((sx * (p - b / 2 + 0.03), sx * (p + b / 2 - 0.12)))
        if b > 0.25: feld(a, x0_, x1_, 0.22, 1.10, 0.0, br=0.035); feld(a, x0_, x1_, 1.22, 2.6, 0.0, mat='eiche', br=0.035)
    [a.quader((W / 2 - w - 0.02, 0.05, 0.16), 'eiche_q', T(sx * (W / 2 + w + 0.02) / 2, -0.025, 0), fase=0.015) for sx in (-1, 1)]   # Sockelleiste nur neben der Öffnung
    if rune: [a.scheibe(kreis(0.15, 0, 0, 28 if PC else 14)[::-1], 0, 'ring', T(x, -0.215, z, 0, 0, 0)) for x, z in [(p.x, p.y) for p in (V((*bo[j], 0)).lerp(V((0, k * 0.8, 0)), -br * 0.32 / max(0.1, (V((*bo[j], 0)) - V((0, k * 0.8, 0))).length)) for j in ((5, 11, 16, 20, 25, 31) if PC else (3, 6, 9, 11, 14, 17)))]]; kopfgesims(a, 4.10)
    else:
        a.quader((2.10, 0.08, 0.52), 'eiche', T(0, -0.06, 3.38), fase=0.02); a.leiste([(-1.05, 3.38), (1.05, 3.38), (1.05, 3.90), (-1.05, 3.90)][::-1], rundung([(0.02, -0.02), (0.022, -0.115), (0.008, -0.138), (-0.016, -0.142), (-0.034, -0.126), (-0.050, -0.124), (-0.057, -0.08)], 65, True, 22), 'gold', zu_=True); [(schnecke(a, sx * 1.14, -0.085, 3.60, 0.115, sx, 'gold', 0.024, 1.6), blattwerk(a, (0, 0, 0), 0.24, 0.12, 'gold', T(sx * 1.09, -0.070, 3.72, 0, 0, sx * 0.55), 0.35)) for sx in (-1, 1)]; kopfgesims(a, 3.98, False)
torwand('HB_Torwand', 3, 0.95, 2.0, 2.95, 0.24); torwand('HB_Portal', 4, 1.32, 2.45, 3.98, 0.30, True)
# ---- Fensterwand der Empore und schlichte Wand mit Tapete
from bau_teile import masswerk
a = Bau('HB_Fenster', 5, vorn=1); bo = spitzbogen(1.05, 0.80, 2.75, 3.86, NB); a.wandloch([(x * 1.12, z if z < 2.75 else 2.75 + (z - 2.75) * 1.1) for x, z in bo], -W / 2, W / 2, 0.70, 3.99, 0.0, 'eiche'); a.leiste(bo, [(0.004, 0.42), (0.004, 0.10), (0.05, 0.10), (0.05, 0.42)], 'stein', glatt=False); bogenrahmen(a, bo, 0.0, 0.22, 0.13, 'stein'); masswerk(a, 1.05, 0.80, 2.75, 3.86, 0.34); unterbau(a); [feld(a, sx * 1.47 - 0.14, sx * 1.47 + 0.14, 0.95, 2.4, 0.0, mat='eiche', br=0.03) for sx in (-1, 1)]; a.quader((2.3, 0.62, 0.06), 'eiche_q', T(0, 0.11, 0.745), fase=0.02); kopfgesims(a)
a = Bau('HB_Wand', 6, vorn=1); unterbau(a); a.quader((W, 0.05, 0.10), 'eiche_q', T(0, -0.02, 0.78), fase=0.015); kopfgesims(a); a = Bau('HB_Wand_T', 7, vorn=1); wandflaeche(a, -W / 2, W / 2, 0.80, 4.02, 'tapete')
# ---- Säule auf den Ecken, Konsole darüber
a = Bau('HB_Saeule', 8, vorn=1, dichte=0.95)
a.quader((0.56, 0.50, 0.16), 'stein', T(0, -0.15, 0), fase=0.04); a.quader((0.48, 0.44, 0.56), 'stein_f', T(0, -0.14, 0.14), fase=0.03, grav=dict(b=0.42, h=0.42, z=0.06)); a.quader((0.56, 0.50, 0.08), 'stein', T(0, -0.15, 0.68), fase=0.03)
a.dreh([(0.225, 0.76), (0.236, 0.785), (0.226, 0.812), (0.205, 0.820), (0.196, 0.840), (0.208, 0.858), (0.206, 0.876), (0.184, 0.888), (0.170, 0.92)], 'eiche', 16, T(0, -0.16, 0)); KA_ = (lambda w: 1 - 0.060 * (0.5 + 0.5 * math.cos(w * 16)) ** 0.6) if PC else (lambda w: 1 - 0.05 * (round(w * 7 / pi) % 2))
for z0, z1, r0, r1 in ((0.98, 2.20, 0.166, 0.159), (2.26, 3.56, 0.159, 0.150)): a.dreh([(r0 * 0.94, z0), (r0, z0 + 0.03), (r1, z1 - 0.03), (r1 * 0.94, z1)], 'eiche', 64 if PC else 14, T(0, -0.16, 0), kante=KA_, hart=True, eckig=True)
for z in (0.92, 2.2, 3.56): a.dreh([(0.166, z), (0.178, z + 0.006), (0.194, z + 0.022), (0.196, z + 0.034), (0.182, z + 0.050), (0.170, z + 0.060)], 'gold', 16, T(0, -0.16, 0)); PC and z > 2 and z < 3 and perlen(a, [(0.192 * math.cos(w), -0.16 + 0.192 * math.sin(w), z + 0.028) for w in (-pi + pi * k_ / 13 for k_ in range(14))], 0.010)
a.dreh([(0.150, 3.62), (0.158, 3.70), (0.182, 3.80), (0.226, 3.90), (0.252, 3.93), (0.262, 3.96)], 'gold', 16, T(0, -0.16, 0))
for nr, (n_, z, l, b_, r_, bi) in enumerate(((8, 3.625, 0.17, 0.125, 0.150, 0.75), (8, 3.655, 0.27, 0.120, 0.158, 0.80)) if PC else ((7, 3.63, 0.27, 0.13, 0.150, 0.75),)):
    for k_ in range(n_): w = tau * (k_ + 0.5 * nr) / n_; (math.cos(w) > -0.75) and blattwerk(a, (0, -r_, z), l, b_, 'gold', T(0, -0.16, 0, w), bi)
for w in (-pi / 4, -3 * pi / 4): Lv = T(0, -0.16, 0, w); schnecke(a, 0.272, 0, 3.892, 0.058, -1, 'gold', 0.019, 1.4, Lv); a.rohr(kurve([(0.150, 0, 3.70), (0.166, 0, 3.80), (0.196, 0, 3.872), (0.214, 0, 3.892)], 3), [0.012, 0.016, 0.018, 0.019], 'gold', 8, Lv)
a.quader((0.60, 0.54, 0.09), 'stein', T(0, -0.17, 3.96), fase=0.03); a.quader((0.50, 0.46, HS - 4.05), 'eiche_q', T(0, -0.15, 4.05), fase=0.03); a.quader((0.56, 0.54, 0.06), 'gold', T(0, -0.17, HS - 0.16), fase=0.02)
c = kreis(0.135, 0, 4.255, 32 if PC else 16); a.scheibe(c, -0.39, 'deckenstern'); a.leiste(c, rundung([(0.014, -0.37), (0.016, -0.400), (0.006, -0.412), (-0.008, -0.411), (-0.015, -0.402), (-0.015, -0.37)], 70, True, 18) if PC else [(0.014, -0.37), (0.010, -0.410), (-0.012, -0.408), (-0.015, -0.37)], 'gold', zu_=True)   # Sternscheibe auf dem Kopfstück
SV = (EC - A) ; OBEN_UNTEN = [(x, y, z) for x in (-2, 0, 2) for y in (-1.0, -2.2, -4, -8, -14) for z in (1.6, -3.4, -2.0, 3.0)]
a = Bau('HB_Konsole', 9, augen=[(x, y, z - 5) for x in (-3, -1, 1, 3) for y in (-0.8, -2, -3.4, -6, -10) for z in (1.6, 2.4)]); L_ = 3.05   # Kragbalken unter der Empore, Oberkante z = 0
UK = [(0.18, -0.64), (0.32, -0.63), (0.46, -0.565), (0.62, -0.445), (0.85, -0.335), (1.20, -0.262), (1.75, -0.215), (2.35, -0.190), (2.72, -0.185), (2.86, -0.200), (2.97, -0.180), (3.03, -0.125), (L_, -0.10)]   # geschwungene Unterkante (Abstand zur Wand, Höhe)
UK = [(p[1], p[2]) for p in kurve([(0, x, z) for x, z in UK], 3 if PC else 1)]; bk = 0.088
def bandflaeche(F, mat, m):   # Streifen quer zur Unterkante: F(i, j) -> Punkt, i längs, j quer
    b = bmesh.new(); X = [[b.verts.new(F(i, j)) for j in range(m + 1)] for i in range(len(UK))]
    for i in range(len(UK) - 1): [b.faces.new((X[i][j], X[i][j + 1], X[i + 1][j + 1], X[i + 1][j])) for j in range(m)]
    a.nimm(b, mat, None, 0.4)
for sx in (-1, 1): bandflaeche(lambda i, j: (sx * bk, -UK[i][0], (UK[i][1] if (j == 0) == (sx > 0) else 0.0)), 'eiche', 1)
KP = [(bk, 0.0), (bk - 0.012, -0.012), (0.045, -0.012), (0.030, -0.004), (-0.030, -0.004), (-0.045, -0.012), (-bk + 0.012, -0.012), (-bk, 0.0)] if PC else [(bk, 0.0), (-bk, 0.0)]
bandflaeche(lambda i, j: (KP[j][0], -UK[i][0], UK[i][1] + KP[j][1]), 'eiche', len(KP) - 1); fein.q(a, -bk - 0.003, bk + 0.003, -L_ - 0.004, -L_ + 0.07, -0.125, 0.0, 'eiche', fase=0.004)
for sx in (-1, 1): a.rohr([(sx * (bk + 0.002), -x, z + 0.004) for x, z in UK[:-2]], 0.011, 'gold', 7); PC and a.rohr([(sx * (bk + 0.002), -x, z + 0.050) for x, z in UK[5:-5]], 0.006, 'gold', 6)
def ranke(u, w):   # Akanthusblatt, das der Unterkante folgt und vorn abrollt
    s = 2 * u - 1; k_ = w * (len(UK) - 1) * 0.42; i = min(len(UK) - 2, int(k_)); r = k_ - i; x, z = (UK[i][n_] + (UK[i + 1][n_] - UK[i][n_]) * r for n_ in (0, 1)); br = 0.078 * max(0.03, math.sin(pi * min(1, 0.16 + 0.84 * w)) ** 0.6) * (1 + 0.16 * math.sin(w * 4 * tau)); ab_ = 0.034 * (1 - 0.6 * s * s) + 0.016 * abs(math.sin(s * pi * 1.5)) - 0.012 * (abs(s) < 0.1) + max(0, w - 0.90) * 0.22
    return (s * br, -x, z - ab_)
flaeche(a, ranke, *((10, 34) if PC else (10, 20)), 'gold', None, 0.6, um=True)
a.dreh([(0.0, -0.17), (0.012, -0.158), (0.018, -0.145), (0.010, -0.134), (0.040, -0.118), (0.056, -0.088), (0.052, -0.055), (0.036, -0.038), (0.046, -0.026), (0.044, 0.0)], 'gold', 12, T(0, -L_ + 0.16, -0.185))
for sx in (-1, 1): Ls = T(0.092, 0, 0, pi / 2) @ M.Identity(4); Ls = Ls if sx > 0 else M.Diagonal((-1, 1, 1, 1)) @ Ls; schnecke(a, -0.44, 0, -0.30, 0.125, 1, 'gold', 0.019, 1.7, Ls); schnecke(a, -2.86, 0, -0.095, 0.052, -1, 'gold', 0.011, 1.4, Ls); PC and a.rohr(kurve([(sx * 0.092, -0.565 , -0.30), (sx * 0.092, -0.66, -0.225), (sx * 0.092, -1.05, -0.165), (sx * 0.092, -1.8, -0.115), (sx * 0.092, -2.75, -0.080)], 4), [0.015, 0.012, 0.011, 0.009, 0.007], 'gold', 6)
# ---- Empore: Bodenplatte (Oberkante z = 0), Geländer, Pfosten
gi = 2 * GI * TA; dt = A - GI
a = Bau('HB_Empore', 10, augen=OBEN_UNTEN, dichte=0.95)
b = bmesh.new(); l = b.loops.layers.uv.new('G'); R = [[b.verts.new(((-0.5 + i / 4) * (W + 0.25 + (gi - W - 0.25) * j / 5), 0.45 - (dt + 0.45) * j / 5, 0)) for i in range(5)] for j in range(6)]
for j in range(5):
    for i in range(4):
        f = b.faces.new((R[j + 1][i], R[j + 1][i + 1], R[j][i + 1], R[j][i]))
        for q in f.loops: q[l].uv = (q.vert.co.x / 2, q.vert.co.y / 2)
a.nimm(b, 'parkett', None, 0.5)
def tz(y): return W + (gi - W) * min(1, max(0, -y / dt))
for j in range(3):   # Kassetten der Unterseite
    y0, y1 = -0.10 - j * 1.0, -1.02 - j * 1.0; w0, w1 = tz(y0) / 2 - 0.06, tz(y1) / 2 - 0.06; UN = T(0, 0, 0, pi) @ T(0, 0, 0, 0, pi / 2); a.scheibe([(-w0, y0), (w0, y0), (w1, y1), (-w1, y1)], 0, 'deckenstern', T(0, 0, -0.20) @ UN, uv=(-0.55, (y0 + y1) / 2 - 0.55, 0.55, (y0 + y1) / 2 + 0.55)); [a.quader((2 * w0 + 0.1, 0.09, 0.14), 'eiche_q', T(0, y, -0.30), fase=0.02) for y in ((y0 + 0.05, y1 - 0.045) if j == 2 else (y0 + 0.05,))]; a.leiste([(-w0 + 0.03, y0 - 0.02), (w0 - 0.03, y0 - 0.02), (w1 - 0.03, y1 + 0.10), (-w1 + 0.03, y1 + 0.10)][::-1], rundung([(0, -0.195), (0, -0.250), (-0.020, -0.262), (-0.042, -0.240), (-0.058, -0.232), (-0.066, -0.195)], 60, True, 24), 'gold', zu_=True, lage=UN)
a.quader((W + 0.06, 0.05, 0.28), 'eiche', T(0, -0.02, -0.42), fase=0)   # schließt den Spalt zwischen Wandgesims und Decke unter der Empore
a.quader((gi + 0.03, 0.10, 0.40), 'eiche_q', T(0, -dt + 0.05, -0.40), fase=0.015); a.quader((gi + 0.02, 0.03, 0.24), 'fries', T(0, -dt - 0.01, -0.33), fase=0, grav=dict(b=1.72, h=0.24, z=0)); [a.quader((gi + 0.04, 0.05, 0.03), 'gold', T(0, -dt - 0.015, z), fase=0.01) for z in (-0.36, -0.09)]; a.quader((gi + 0.05, 0.16, 0.05), 'eiche_q', T(0, -dt + 0.03, -0.035), fase=0.015)
BAL = [(0.030, 0.10), (0.035, 0.110), (0.035, 0.128), (0.024, 0.142), (0.0175, 0.165), (0.0200, 0.190), (0.0330, 0.240), (0.0445, 0.300), (0.0465, 0.345), (0.0400, 0.420), (0.0270, 0.510), (0.0185, 0.590), (0.0165, 0.640), (0.0260, 0.656), (0.0260, 0.672), (0.0170, 0.688), (0.0200, 0.735), (0.0320, 0.768), (0.0320, 0.80)]   # gedrechselte Docke mit Bauch, Kehle und Wulst
if not PC: BAL = [BAL[i] for i in (0, 4, 6, 8, 10, 12, 13, 15, 18)]
HOLM = rundung([(0.862, -0.030), (0.872, -0.034), (0.880, -0.052), (0.902, -0.061), (0.922, -0.056), (0.936, -0.040), (0.948, -0.030), (0.954, 0), (0.948, 0.030), (0.936, 0.040), (0.922, 0.056), (0.902, 0.061), (0.880, 0.052), (0.872, 0.034), (0.862, 0.030)], 60, True, 24) if PC else [(0.862, -0.030), (0.880, -0.054), (0.920, -0.058), (0.952, -0.026), (0.952, 0.026), (0.920, 0.058), (0.880, 0.054), (0.862, 0.030)]   # Handlauf im Schnitt: (Höhe, Tiefe)
def docke(a, m, L): a.dreh(BAL, m, 8, L, hart=True)
def gelaender(a, x0, x1, n):
    a.leiste([(x0, 0), (x1, 0)], [(0.02, -0.050), (0.075, -0.050), (0.092, -0.038), (0.10, -0.034), (0.10, 0.034), (0.092, 0.038), (0.075, 0.050), (0.02, 0.050)], 'eiche_q'); a.leiste([(x0, 0), (x1, 0)], HOLM, 'eiche_q'); kasten(a, x0, x1, -0.026, 0.026, 0.80, 0.866, 'eiche_q', fase=0)
    for i in range(n):
        docke(a, 'gold' if i % 3 == 1 else 'eiche', T(x0 + (x1 - x0) * (i + 0.5) / n, 0, 0))
        if PC and i: x = x0 + (x1 - x0) * i / n; a.rohr([(x - 0.5 * (x1 - x0) / n * math.cos(w), 0, 0.725 + 0.070 * math.sin(w)) for w in (pi * k_ / 8 for k_ in range(9))], 0.0055, 'gold', 5)
gg = 2 * (GI + 0.10) * TA; a = Bau('HB_Gelaender', 11); gelaender(a, -gg / 2, gg / 2, 9)
KNAUF = [(0.050, 1.02), (0.058, 1.030), (0.050, 1.042), (0.034, 1.052), (0.040, 1.062), (0.066, 1.080), (0.083, 1.108), (0.087, 1.135), (0.080, 1.168), (0.060, 1.196), (0.032, 1.212), (0.015, 1.217), (0.020, 1.230), (0.012, 1.244), (0.0, 1.249)]
def pfosten(a, L=T()):
    a.quader((0.15, 0.15, 0.98), 'eiche', L, fase=0.014); a.dreh(KNAUF, 'gold', 14, L)
    for z, P in ((0.955, [(0.0, 0.070), (0.0, 0.086), (0.014, 0.098), (0.040, 0.098), (0.052, 0.088), (0.066, 0.056), (0.066, 0.0)]), (0.0, [(0.0, 0.070), (0.0, 0.096), (0.085, 0.096), (0.098, 0.088), (0.112, 0.080), (0.112, 0.070)])):
        sims4(a, z, P, L)
    [sims4(a, z, [(0.0, 0.073), (0.004, 0.082), (0.014, 0.0865), (0.024, 0.082), (0.028, 0.073)], L, 'gold') for z in (0.125, 0.80)]
    if PC:   # vertiefte Füllung mit Goldstab und Raute auf jeder Seite
        g = a.lage
        for k_ in range(4): a.lage = g @ L @ T(0, 0, 0, k_ * pi / 2); a.leiste([(-0.045, 0.185), (0.045, 0.185), (0.045, 0.770), (-0.045, 0.770)][::-1], [(0.0045, -0.070), (0.0045, -0.079), (-0.0010, -0.082), (-0.0065, -0.079), (-0.0065, -0.070)], 'gold', zu_=True); niete(a, (0, -0.074, 0.4775), 0.017, 'gold', None, 0.7, 8)
        a.lage = g
def sims4(a, z, P, L=None, mat='eiche_q'):   # umlaufendes Gesims am quadratischen Pfosten: P = [(Höhe, Ausladung), …]
    b = bmesh.new(); R = [[b.verts.new((sx * r, sy * r, z + h)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for h, r in P]
    for A_, B_ in zip(R, R[1:]): [b.faces.new((A_[i], A_[(i + 1) % 4], B_[(i + 1) % 4], B_[i])) for i in range(4)]
    b.faces.new(R[0][::-1]); b.faces.new(R[-1]); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); a.nimm(b, mat, L)
a = Bau('HB_Pfosten', 12); pfosten(a)
# ---- Treppenstufe: 27 Stufen auf 56°, zwischen r = 8,15 und 9,65; _L steigt gegen, _R im Uhrzeigersinn (von oben gesehen)
DW, ST = math.radians(56 / 27), 5.0 / 27; bogen = lambda r, w, z=0: (r * math.sin(w), r * math.cos(w), z)
for nm, sg in (('L', -1), ('R', 1)):
    a = Bau('HB_Stufe_' + nm, 13, augen=[(r * math.sin(w), r * math.cos(w), z) for r in (7, 8.5, 9.3, 11, 5, 2) for w in (-0.5, -0.25, -0.1, 0.08, 0.25) for z in (-1.6, 0.4, 1.8, 3)]); v, h = -sg * DW / 2, sg * DW / 2
    def bogenplatte(r0, r1, w0, w1, z0, z1, mat, fase=0.01):
        u = [bogen(r0, w0)[:2], bogen(r1, w0)[:2], bogen((r0 + r1) / 2 * 0 + r1, w1)[:2], bogen(r0, w1)[:2]]; f = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(u, u[1:] + u[:1])); a.platte(u if f > 0 else u[::-1], z0, z1, mat, fase=fase, unten=True)
    bogenplatte(8.20, 9.60, v * 1.12, h, ST - 0.045, ST, 'eiche_q', 0.010); a.rohr([bogen(8.20, v * 1.12, ST - 0.0225), bogen(8.90, v * 1.12, ST - 0.0225), bogen(9.60, v * 1.12, ST - 0.0225)], 0.0225, 'eiche_q', 10, spitz=False); bogenplatte(8.22, 9.58, v, v + sg * 0.004, -0.02, ST - 0.04, 'eiche', 0); bogenplatte(8.48, 9.32, v * 1.2, h, ST, ST + 0.012, 'samt', 0.006); a.rohr([bogen(8.48, v * 1.12, ST - 0.0215), bogen(9.32, v * 1.12, ST - 0.0215)], 0.0335, 'samt', 12, spitz=False); bogenplatte(8.48, 9.32, v * 1.0 - sg * 0.0012, v * 1.0, 0.0, ST - 0.03, 'samt', 0); PC and (a.rohr([bogen(8.43, h * 0.93, ST * 1.0 + 0.020), bogen(9.37, h * 0.93, ST + 0.020)], 0.008, 'gold', 8, spitz=False), [a.dreh([(0, -0.016), (0.010, -0.008), (0.013, 0.0), (0.010, 0.008), (0, 0.016)], 'gold', 8, M.Translation(bogen(r_, h * 0.93, ST + 0.020))) for r_ in (8.42, 9.38)])
    def schraeg(r0, r1, z0, z1, mat):   # Balken, der mit der Treppe steigt
        b = bmesh.new(); V8 = [b.verts.new(bogen(r, w, z + dz)) for w, dz in ((v, 0), (h, ST)) for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1))]; [b.faces.new([V8[i] for i in q]) for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]; bmesh.ops.recalc_face_normals(b, faces=b.faces)
        c = sum((x.co for x in b.verts), V()) / 8; f0 = list(b.faces)[0]
        if (f0.calc_center_median() - c).dot(f0.normal) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
        a.nimm(b, mat, None, 0.4, glatt=False)
    def schraegprofil(r, P, mat):   # wie schraeg, aber mit Profil P = [(Ausladung, Höhe), …]: Handlauf und Gesimse steigen mit
        m = 3 if PC else 1; b = bmesh.new(); R = [[b.verts.new(bogen(r + dr, v + (h - v) * k_ / m, z + ST * k_ / m)) for dr, z in P] for k_ in range(m + 1)]
        for A_, B_ in zip(R, R[1:]): [b.faces.new((A_[i], A_[(i + 1) % len(P)], B_[(i + 1) % len(P)], B_[i])) for i in range(len(P))]
        q_ = list(b.faces)[0]; q_.normal_update(); c = sum((x.co for x in R[0]), V()) / len(P)
        if (q_.calc_center_median() - c).dot(q_.normal) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
        a.nimm(b, mat, None, 0.4)
    HL = [(dy, z + 0.128) for z, dy in HOLM]; WANGE = [(-0.050, -0.30), (0.050, -0.30), (0.050, -0.255), (0.058, -0.245), (0.058, -0.215), (0.050, -0.205), (0.050, 0.105), (0.066, 0.125), (0.066, 0.150), (0.056, 0.172), (0.056, 0.195), (0.044, 0.205), (-0.044, 0.205), (-0.056, 0.195), (-0.056, 0.172), (-0.066, 0.150), (-0.066, 0.125), (-0.050, 0.105), (-0.050, -0.205), (-0.058, -0.215), (-0.058, -0.245), (-0.050, -0.255)]
    for r in (8.15, 9.65):
        schraegprofil(r, WANGE if PC else [(-0.050, -0.30), (0.050, -0.30), (0.050, 0.11), (0.064, 0.135), (0.050, 0.205), (-0.050, 0.205), (-0.064, 0.135), (-0.050, 0.11)], 'eiche'); schraegprofil(r, [(-0.0655, 0.127), (0.0655, 0.127), (0.0690, 0.1375), (0.0655, 0.148), (-0.0655, 0.148), (-0.0690, 0.1375)], 'gold'); schraegprofil(r, HL, 'eiche_q'); schraeg(r - 0.026, r + 0.026, 0.928, 0.995, 'eiche_q')
        for k_, w_ in enumerate((v * 0.5, h * 0.5)): a.dreh([(q_, z * 1.0 + 0.12) for q_, z in BAL], 'gold' if k_ else 'eiche', 8, M.Translation(bogen(r, w_, ST * (0.5 + w_ / (sg * DW)))), hart=True)
        if PC:   # Volute unter jeder Stufe auf beiden Seiten der Wange
            for s_ in (-1, 1): schnecke(a, 0, 0, 0, 0.060, 1, 'gold', 0.011, 1.5, T(*bogen(r + s_ * 0.052, 0, -0.055), pi if s_ > 0 else 0))
    schraeg(8.2, 9.6, -0.24, -0.20, 'eiche')
# ---- Balkon vor dem Schlafturm: ±14°, r = 7,6 … 9,82
a = Bau('HB_Balkon', 15, augen=[(r * math.sin(w), r * math.cos(w), z) for r in (3, 6, 7.2, 8.7, 11) for w in (-0.6, -0.2, 0, 0.2, 0.6) for z in (1.6, 3, -3.2, -2)]); BW = math.radians(14); n = 8; RI, RA = 7.6, 9.83
b = bmesh.new(); l = b.loops.layers.uv.new('G'); R = [[b.verts.new(bogen(RI + (RA - RI) * j / 3, -BW + 2 * BW * i / n)) for i in range(n + 1)] for j in range(4)]
for j in range(3):
    for i in range(n):
        f = b.faces.new((R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i]))
        for q in f.loops: q[l].uv = (q.vert.co.x / 2, q.vert.co.y / 2)
a.nimm(b, 'parkett', None, 0.5)
for i in range(n):
    w = -BW + 2 * BW * (i + 0.5) / n; b_ = 2 * RI * math.sin(BW / n) + 0.02; L = T(0, 0, 0, -w); Lr = L @ T(0, RI, 0); a.quader((b_, 0.12, 0.40), 'eiche_q', Lr @ T(0, 0.04, -0.40), fase=0.015); a.quader((b_, 0.03, 0.24), 'fries', Lr @ T(0, -0.03, -0.33), fase=0, grav=dict(b=1.72, h=0.24, z=0)); [a.quader((b_, 0.06, 0.03), 'gold', Lr @ T(0, -0.035, z), fase=0.01) for z in (-0.36, -0.09)]; a.lage = Lr @ T(0, 0.10, 0); gelaender(a, -b_ / 2, b_ / 2, 2); a.lage = M.Identity(4)
    y0, y1 = RI + 0.1, RA; hw = lambda y: y * math.tan(BW / n); a.scheibe([(-hw(y0), y0), (hw(y0), y0), (hw(y1), y1), (-hw(y1), y1)], 0, 'eiche', L @ T(0, 0, -0.22) @ UN); a.quader((0.09, RA - RI, 0.14), 'eiche', T(0, 0, 0, -(w - BW / n)) @ T(0, (RA + RI) / 2, -0.33), fase=0.02)
for sx in (-1, 1): L = T(0, 0, 0, -sx * BW); pfosten(a, L @ T(0, RI + 0.10, 0)); pfosten(a, L @ T(0, 8.10, 0)); a.quader((0.10, RA - RI, 0.40), 'eiche', L @ T(-sx * 0.05, (RA + RI) / 2, -0.40), fase=0.015); a.quader((0.10, 0.42, 0.09), 'eiche_q', L @ T(0, RI + 0.30, 0.86), fase=0.02); pfosten(a, L @ T(0, GI + 0.10, 0))
# ---- Kranz über der Empore, Kuppelrippen, Ringe, Auge
KH = 1.10; # gesehen von unten (Halle 8 m darunter, Museum und Sternwarte 2 bis 6 m) und von der Empore schräg herauf
KRANZ = [(d * math.sin(w), -0.5 - d * math.cos(w), z) for d in (0.8, 2.0, 4.5, 9.0, 16.0) for w in (-1.2, -0.6, -0.15, 0.3, 0.8, 1.2) for z in (-7.6, -5.0, -3.2, -2.0, -0.6)]
a = Bau('HB_Kranz', 16, vorn=1, augen=KRANZ, dichte=0.8)
a.quader((W, 0.30, 0.16), 'eiche_q', T(0, -0.10, 0), fase=0.03); a.quader((W, 0.10, 0.62), 'deckenstern', T(0, -0.02, 0.16), fase=0, grav=dict(b=0.62, h=0.62, z=0)); k = len(a.G)
for i in range(k - 6, k): a.G[i] = [((u - 0.5) + 0.5, v_) for u, v_ in a.G[i]]
for x in (-1.08, 0, 1.08): c = kreis(0.25, x, 0.47, 28 if PC else 16); a.scheibe(c, -0.09, 'deckenstern'); a.leiste(c, rundung([(0.02, -0.05), (0.022, -0.100), (0.008, -0.124), (-0.010, -0.122), (-0.022, -0.105), (-0.022, -0.05)], 70, True, 24) if PC else [(0.02, -0.05), (0.014, -0.120), (-0.018, -0.115), (-0.022, -0.05)], 'gold', zu_=True)
a.leiste([(-W / 2, 0.76), (W / 2, 0.76)], rundung([(0, 0), (0, -0.10), (0.05, -0.12), (0.08, -0.26), (0.16, -0.36), (0.22, -0.385), (0.23, -0.40), (0.31, -0.415), (0.34, -0.39), (0.34, 0.2)], 60, True, 22), 'eiche_q'); a.quader((W, 0.03, 0.03), 'gold', T(0, -0.385, 0.99), fase=0.01); [a.quader((0.12, 0.20, 0.12), 'eiche', T(-W / 2 + W * (i + 0.5) / 12, -0.14, 0.72), fase=0.02) for i in range(12)]
kup = lambda p: (12.75 * math.cos(p), 8.0 * math.sin(p)); PH = [1.422 * i / 18 for i in range(19)] if PC else [0.0, 0.16, 0.32, 0.48, 0.64, 0.80, 0.95, 1.10, 1.25, 1.422]; KA = lichteck(0, 11.5, -9.0, -4.0, 60)
a = Bau('HB_Rippe', 17, augen=[(x, y - EC, z) for x, y, z in KA], dichte=0.7); Q = [(EC - kup(p)[0], kup(p)[1]) for p in PH]; Q[0] = (Q[0][0], -0.1); LR = T(0, 0, 0, -pi / 2)
a.leiste(Q, [(0.16, -0.10), (-0.05, -0.105), (-0.07, -0.125), (-0.11, -0.120), (-0.13, -0.090), (-0.18, -0.070), (-0.18, 0.070), (-0.13, 0.090), (-0.11, 0.120), (-0.07, 0.125), (-0.05, 0.105), (0.16, 0.10)] if PC else [(0.16, -0.10), (-0.10, -0.12), (-0.18, -0.07), (-0.18, 0.07), (-0.10, 0.12), (0.16, 0.10)], 'eiche', lage=LR); a.leiste(Q, [(-0.17, -0.042), (-0.200, -0.036), (-0.218, 0), (-0.200, 0.036), (-0.17, 0.042)], 'gold', lage=LR)
for nr, p in enumerate((0.40, 0.80, 1.14)):
    r, z = kup(p); a = Bau(f'HB_Ring{nr + 1}', 18 + nr, augen=KA, dichte=0.7); m = 8 if PC else 4; P = [bogen(r / math.cos(0), -pi / 12 + pi / 6 * i / m, z) for i in range(m + 1)]; a.rohr(P, 0.085, 'eiche', 10, spitz=False); a.rohr([(x * (r - 0.09) / r, y * (r - 0.09) / r, q - 0.02) for x, y, q in P], 0.025, 'gold', 6, spitz=False); a.dreh([(0.0, -0.20), (0.016, -0.185), (0.022, -0.168), (0.012, -0.156), (0.060, -0.132), (0.098, -0.085), (0.104, -0.045), (0.086, 0.0), (0.06, 0.04)], 'gold', 14, T(0, r - 0.05, z))
r, z = kup(PH[-1]); a = Bau('HB_Auge', 22, augen=KA, dichte=0.8); a.dreh([(r - 0.16, -0.22), (r + 0.16, -0.18), (r + 0.18, 0.10), (r - 0.14, 0.12), (r - 0.18, 0.0), (r - 0.16, -0.22)][::-1], 'eiche', 48 if PC else 24, T(0, 0, z), innen=False, hart=True, eckig=True); a.dreh([(r - 0.17, -0.20), (r - 0.23, -0.12), (r - 0.17, -0.04)][::-1], 'gold', 48 if PC else 24, T(0, 0, z), innen=True, hart=True, eckig=True)
for i in range(8): w = tau * i / 8; a.rohr([(0.30 * math.cos(w), 0.30 * math.sin(w), z - 0.05), ((r - 0.12) * math.cos(w), (r - 0.12) * math.sin(w), z - 0.02)], [0.05, 0.035], 'gold', 5, spitz=False)
a.dreh([(0.0, -0.62), (0.05, -0.55), (0.10, -0.40), (0.26, -0.22), (0.34, -0.08), (0.30, 0.05), (0.0, 0.10)], 'gold', 48 if PC else 16, T(0, 0, z), kante=lambda w: 1 - 0.09 * (0.5 + 0.5 * math.cos(w * 8)), eckig=True)
# ---- Boden der Halle (24-Eck ab r = 4,5) und Medaillon
a = Bau('HB_Boden', 23, dichte=1.0, augen=[(x, y + 9, 1.6) for x in (-3, 0, 3) for y in (-6, -2, 2, 4)]); b = bmesh.new(); l = b.loops.layers.uv.new('G'); J = [4.5, 5.6, 6.8, 8.0, 9.2, 10.4, 11.6, 12.6, 13.4]; R = [[b.verts.new(((-0.5 + i / 3) * 2 * r * TA, r, 0)) for i in range(4)] for r in J]
for j in range(len(J) - 1):
    for i in range(3):
        f = b.faces.new((R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i]))
        for q in f.loops: q[l].uv = (min(0.998, max(0.002, q.vert.co.x / (2 * q.vert.co.y * TA) + 0.5)), (q.vert.co.y - 4.5) / 8.9)
a.nimm(b, 'sektor', None, 0.5)
a = Bau('HB_Medaillon', 24, dichte=1.15, augen=[(x, y, 1.6) for x in (-6, -2, 2, 6) for y in (-6, -2, 2, 6)]); b = bmesh.new(); l = b.loops.layers.uv.new('G'); R = [[b.verts.new((r / math.cos(pi / N) * math.sin(tau * (i + 0.5) / N), r / math.cos(pi / N) * math.cos(tau * (i + 0.5) / N), 0)) for i in range(N)] for r in (4.5, 3.4, 2.3, 1.2)]
for A_, B_ in zip(R, R[1:]): [b.faces.new((A_[(i + 1) % N], A_[i], B_[i], B_[(i + 1) % N])) for i in range(N)]
b.faces.new(R[-1][::-1])
for f in b.faces:
    for q in f.loops: q[l].uv = (q.vert.co.x / 9.08 + 0.5, q.vert.co.y / 9.08 + 0.5)
a.nimm(b, 'karte', None, 0.5)
# ---- Großer Kamin im Süden
a = Bau('HB_Kamin', 25, vorn=1, dichte=1.0); w = 1.0
for sx in (-1, 1):   # Wand neben dem Kamin bis zu den Säulen, das Gesims der Halle läuft dahinter durch
    x0_, x1_ = sorted((sx * 1.32, sx * (W / 2 + 0.02))); fein.q(a, x0_, x1_, 0.0, 0.05, 0.0, 4.62, 'eiche', 0); fein.q(a, x0_, x1_, -0.03, 0.0, 0.0, 0.18, 'eiche_q', 0.01); fein.q(a, x0_, x1_, -0.045, 0.0, 1.76, 1.84, 'eiche_q', 0.012); x0_, x1_ = sorted((sx * 1.385, sx * 1.565)); feld(a, x0_, x1_, 0.26, 1.68, 0.0, br=0.03); feld(a, x0_, x1_, 1.92, 3.90, 0.0, mat='eiche', br=0.03)
kopfgesims(a, 3.98, False)
for sx in (-1, 1):
    a.quader((0.54, 1.00, 0.10), 'stein', T(sx * 1.30, -0.48, 0), fase=0.03); a.quader((0.49, 0.93, 0.08), 'stein', T(sx * 1.30, -0.45, 0.10), fase=0.035); a.quader((0.42, 0.82, 1.32), 'stein_f', T(sx * 1.30, -0.41, 0.18), fase=0.03, grav=dict(b=0.40, h=0.40, z=0.45)); a.quader((0.50, 0.98, 0.10), 'stein', T(sx * 1.30, -0.48, 1.48), fase=0.03); a.quader((0.46, 0.90, 0.05), 'stein', T(sx * 1.30, -0.44, 1.435), fase=0.02)
    feld(a, sx * 1.30 - 0.17, sx * 1.30 + 0.17, 0.26, 1.36, -0.815, mat='stein_f', holz='stein', br=0.035); fein.q(a, sx * 1.02 - 0.15, sx * 1.02 + 0.15, -0.95, -0.62, 0.0, 0.16, 'stein', 0.02)
    a.dreh([(0.125, 0.16), (0.132, 0.180), (0.124, 0.205), (0.100, 0.215), (0.108, 0.240), (0.096, 0.262), (0.082, 0.28)], 'stein', 16, T(sx * 1.02, -0.80, 0)); a.dreh([(0.076, 0.28), (0.080, 0.31), (0.072, 1.08), (0.068, 1.10)], 'stein', 40 if PC else 12, T(sx * 1.02, -0.80, 0), kante=(lambda w_: 1 - 0.07 * (0.5 + 0.5 * math.cos(w_ * 10)) ** 0.6) if PC else None, hart=True, eckig=True); a.dreh([(0.070, 1.10), (0.086, 1.108), (0.090, 1.120), (0.084, 1.134), (0.072, 1.14)], 'gold', 16, T(sx * 1.02, -0.80, 0)); a.dreh([(0.072, 1.14), (0.080, 1.22), (0.110, 1.31), (0.128, 1.34)], 'stein', 16, T(sx * 1.02, -0.80, 0)); fein.q(a, sx * 1.02 - 0.145, sx * 1.02 + 0.145, -0.945, -0.60, 1.335, 1.50, 'stein', 0.02)
    [blattwerk(a, (0, -0.074, 1.135), 0.22, 0.095, 'stein', T(sx * 1.02, -0.80, 0, w_), 0.7) for w_ in ((-1.8, -0.9, 0, 0.9, 1.8) if PC else (-0.8, 0.8))]; schnecke(a, sx * 1.30, -0.850, 1.33, 0.095, sx, 'stein', 0.030, 1.5); blattwerk(a, (sx * 1.30, -0.82, 0.98), 0.28, 0.20, 'gold', None, 0.30) if PC else None
bo = [(-w, 0)] + [(w * math.cos(pi - pi * i / (24 if PC else 10)), 1.05 + 0.42 * math.sin(pi * i / (24 if PC else 10))) for i in range((24 if PC else 10) + 1)] + [(w, 0)]; a.wandloch(bo, -1.12, 1.12, 0, 1.62, -0.72, 'stein'); a.leiste(bo, rundung([(0, 0.05), (0, -0.735), (0.020, -0.785), (0.045, -0.770), (0.060, -0.790), (0.100, -0.805), (0.130, -0.790), (0.160, -0.72)], 60, True, 22), 'stein')
fein.q(a, -0.125, 0.125, -0.94, -0.62, 1.36, 1.565, 'stein', 0.02); blattwerk(a, (0, 0, 0), 0.26, 0.20, 'stein', T(0, -0.945, 1.60, 0, 0, pi), 0.35); niete(a, (0, -0.965, 1.55), 0.055, 'gold', None, 0.7, 14)
if PC:   # Girlande aus Blättern und Früchten zwischen Schlussstein und Säulen
    for sx in (-1, 1):
        P = [(sx * (0.17 + 0.64 * k_ / 12), -0.83, 1.575 - 0.085 * math.sin(pi * k_ / 12)) for k_ in range(13)]; a.rohr(P, [0.012 + 0.014 * math.sin(pi * k_ / 12) for k_ in range(13)], 'stein', 7)
        [blattwerk(a, (0, 0, 0), 0.085, 0.050, 'stein', T(x_, y_ - 0.012, z_, 0, 0, sx * (1.55 + 0.45 * (-1) ** k_)), 0.3) for k_, (x_, y_, z_) in enumerate(P[1:-1])]; perlen(a, [(x_, y_ - 0.030, z_ - 0.004) for x_, y_, z_ in P[2:-1:2]], 0.016, 'gold')
a.scheibe([(x, z) for x, z in bo], 0.0, 'dunkel'); a.quader((2.0, 0.9, 0.04), 'dunkel', T(0, -0.42, 0), fase=0); a.quader((3.1, 1.6, 0.05), 'stein', T(0, -0.75, -0.02), fase=0.02)
def umlauf(P, z, xh, yv, mat):   # Gesims, das vorn und an beiden Seiten umläuft: P = [(Ausladung, Höhe), …]
    b = bmesh.new(); R = [[b.verts.new((x * (xh + d) / xh if x else 0, y, z + h)) for x, y in ((-xh, 0.0), (-xh, -yv - d), (xh, -yv - d), (xh, 0.0))] for d, h in P]
    for A_, B_ in zip(R, R[1:]): [b.faces.new((A_[i], A_[i + 1], B_[i + 1], B_[i])) for i in range(3)]
    b.faces.new(R[-1]); b.faces.new(R[0][::-1]); a.nimm(b, mat, None, 0.4)
GS = (lambda P: rundung(P, 60, False, 20)) if PC else (lambda P: P)
umlauf(GS([(0.0, 0), (0.0, 0.03), (0.03, 0.035), (0.03, 0.06), (0.05, 0.075), (0.085, 0.09), (0.10, 0.12), (0.10, 0.150), (0.085, 0.165), (0.0, 0.17)]), 1.58, 1.60, 0.97, 'stein'); umlauf([(0.044, 0.0), (0.052, 0.004), (0.052, 0.018), (0.044, 0.022)], 1.622, 1.60, 0.97, 'gold'); PC and zahnschnitt(a, -1.55, 1.55, -0.965, 1.555, 0.045, 0.055, 0.045, 'stein')
a.quader((2.7, 0.42, 2.30), 'stein', T(0, -0.21, 1.74), fase=0.03); [(a.quader((0.30, 0.52, 1.80), 'stein_h', T(sx * 1.22, -0.26, 1.92), fase=0.02, grav=dict(b=0.28, h=1.5, z=0.1)), a.quader((0.36, 0.57, 0.10), 'stein', T(sx * 1.22, -0.27, 1.75), fase=0.02), a.quader((0.33, 0.54, 0.07), 'stein', T(sx * 1.22, -0.265, 1.85), fase=0.025), a.quader((0.34, 0.55, 0.05), 'gold', T(sx * 1.22, -0.265, 3.60), fase=0.018), a.quader((0.36, 0.57, 0.10), 'stein', T(sx * 1.22, -0.27, 3.74), fase=0.02), schnecke(a, sx * 1.22, -0.545, 3.66, 0.070, sx, 'gold', 0.018, 1.5), blattwerk(a, (sx * 1.22, -0.525, 3.36), 0.24, 0.17, 'stein', None, 0.35)) for sx in (-1, 1)]
R_ = [(-1.0, 1.92), (1.0, 1.92), (1.0, 3.72), (-1.0, 3.72)][::-1]; a.leiste(R_, rundung([(0.055, -0.40), (0.055, -0.455), (0.040, -0.480), (0.015, -0.490), (-0.005, -0.520), (-0.035, -0.528), (-0.055, -0.505), (-0.072, -0.500), (-0.090, -0.470), (-0.090, -0.40)], 60, True, 22), 'gold', zu_=True)
if PC:
    for x, z, r_ in ((-1, 1.92, 0.25), (1, 1.92, -0.25), (1, 3.72, 0.25), (-1, 3.72, -0.25)): [blattwerk(a, (0, 0, 0), 0.15, 0.085, 'gold', T(x * 0.985, -0.512, z + (0.02 if z < 3 else -0.02), 0, 0, w_), 0.25) for w_ in ((0, pi / 2) if x < 0 and z < 3 else (0, -pi / 2) if z < 3 else (pi, pi / 2) if x < 0 else (pi, -pi / 2))]; niete(a, (x, -0.520, z), 0.045, 'gold', None, 0.7, 12)
umlauf(GS([(0.0, 0), (0.0, 0.03), (0.025, 0.04), (0.025, 0.07), (0.05, 0.085), (0.10, 0.12), (0.135, 0.17), (0.145, 0.20), (0.145, 0.235), (0.12, 0.25), (0.02, 0.26)]), 3.82, 1.42, 0.55, 'stein'); umlauf([(0.018, 0.0), (0.030, 0.006), (0.030, 0.020), (0.018, 0.026)], 3.862, 1.42, 0.55, 'gold'); PC and zahnschnitt(a, -1.38, 1.38, -0.545, 3.795, 0.045, 0.055, 0.045, 'stein')
a.quader((2.5, 0.40, 0.55), 'stein', T(0, -0.20, 4.06), fase=0.02); c = kreis(0.24, 0, 4.06, 44 if PC else 20); a.scheibe(c, -0.725, 'wappen'); a.leiste(c, rundung([(0.022, -0.50), (0.024, -0.715), (0.010, -0.748), (-0.012, -0.750), (-0.030, -0.730), (-0.030, -0.70)], 70, True, 24), 'gold', zu_=True); PC and perlen(a, [(0.274 * math.cos(tau * i / 40), -0.712, 4.06 + 0.274 * math.sin(tau * i / 40)) for i in range(40)], 0.012)
[(schnecke(a, sx * 0.40, -0.700, 4.02, 0.095, sx, 'gold', 0.022, 1.6), blattwerk(a, (0, 0, 0), 0.30, 0.13, 'gold', T(sx * 0.44, -0.690, 4.02, 0, 0, sx * pi / 2 * 0.95), 0.3)) for sx in (-1, 1)]

def schauhalle():
    R = lambda i: M.Rotation(-tau * i / N, 4, 'Z')
    for i in range(-7, 8):
        w = R(i) @ T(0, A, 0); s = R(i + 0.5) @ T(0, EC, 0); n = {0: 'HB_Portal', 3: 'HB_Torwand', -3: 'HB_Torwand', 1: 'HB_Kamin'}.get(i, ('HB_Regal', 'HB_Regal_B')[i % 2]); stelle(n, w); stelle('HB_Saeule', s); stelle('HB_Konsole', s @ T(0, 0, HS)); stelle('HB_Saeule', s @ T(0, 0, 5)); n = {0: 'HB_Torwand', 2: 'HB_Fenster', -2: 'HB_Fenster', 4: 'HB_Wand', -5: 'HB_Fenster'}.get(i, ('HB_Regal', 'HB_Regal_B')[i % 2]); stelle(n, w @ T(0, 0, 5)); stelle('HB_Kranz', w @ T(0, 0, 5 + HS))
        if n == 'HB_Wand': stelle('HB_Wand_T', w @ T(0, 0, 5))
        stelle('HB_Empore', w @ T(0, 0, 5)); stelle('HB_Boden', R(i)); 
        if i % 2 == 0: stelle('HB_Rippe', s @ T(0, 0, 10.7)); [stelle(f'HB_Ring{k}', R(i + 1.5) @ T(0, 0, 10.7)) for k in (1, 2, 3)]
        if abs(i) > 0: stelle('HB_Gelaender', R(i) @ T(0, GI + 0.10, 5)); stelle('HB_Pfosten', R(i + 0.5) @ T(0, (GI + 0.10) / math.cos(pi / N), 5))
    stelle('HB_Balkon', T(0, 0, 5)); stelle('HB_Auge', T(0, 0, 10.7)); stelle('HB_Medaillon', T())
    for k in range(27): w = math.radians(70) - DW * (k + 0.5); stelle('HB_Stufe_L', M.Rotation(-w, 4, 'Z') @ T(0, 0, k * ST)); stelle('HB_Stufe_R', M.Rotation(w, 4, 'Z') @ T(0, 0, k * ST))
if __name__ == '__main__': fertig('HB', 'hb', probe_=lambda: (probe('hb_probe.jpg', schauhalle, (0, -7.5, 2.0), (0, 10, 4.6), 1100, 800, 6, 18), foto(ZIEL + '/hb_probe2.jpg', (-1.5, 6.4, 1.8), (-5.5, 12.4, 2.1), 1000, 640, 6, 26), foto(ZIEL + '/hb_probe3.jpg', (4, 7, 7.0), (-6, 9, 5.8), 1000, 640, 6, 20)))
