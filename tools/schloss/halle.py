# Bausatz „Zentralbibliothek“ (HB_…): runde Halle als 24-Eck (Abstand der Wandflächen zur Mitte A = 13 m), Erdgeschoss und Empore je 4,62 m, darüber die Glaskuppel.
# Wandstücke: Ursprung unten in der Mitte der Wandfläche, Schauseite nach -y (zur Hallenmitte). Bogenstücke (Boden, Treppe, Kuppelringe): Ursprung in der Hallenmitte, Mitte des Stücks in +y.
from stoffe import *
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
def buecher(a, z, nr, liste, x_, y0, reihe, luecke=None):   # eine Reihe Bücher auf Höhe z; Serien gleicher Höhe werden ein Block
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
    a.quader((W, 0.16, 0.07), 'eiche_q', T(0, -0.08, z), fase=0.02); a.quader((W, 0.11, 0.24), 'fries', T(0, -0.055, z + 0.07), fase=0.0, grav=dict(b=1.72, h=0.24, z=0)); L = a.G[-6:]; a.quader((W, 0.02, 0.02), 'gold', T(0, -0.12, z + 0.075), fase=0); a.leiste([(-W / 2, z + 0.31), (W / 2, z + 0.31)], [(0, 0), (0, -0.14), (0.05, -0.16), (0.12, -0.25), (0.20, -0.28), (0.26, -0.28), (HS - z - 0.31, -0.24), (HS - z - 0.31, 0)], 'eiche_q', glatt=False)
    if wapp: c = [(0.21 * math.cos(tau * i / 20), z + 0.20 + 0.21 * math.sin(tau * i / 20)) for i in range(20)]; a.scheibe(c, -0.20, 'wappen'); a.leiste(c, [(0.01, 0), (0.01, -0.235), (-0.025, -0.235), (-0.025, -0.19)], 'gold', zu_=True); [volute(a, sx * 0.30, -0.15, z + 0.17, 0.10, sx, dick=0.022) for sx in (-1, 1)]
def unterbau(a, fe=3): a.quader((W, 0.10, 0.72), 'eiche', T(0, -0.03, 0), fase=0); a.quader((W, 0.16, 0.14), 'eiche_q', T(0, -0.06, 0), fase=0.02); w = W / fe; [feld(a, -W / 2 + i * w + 0.10, -W / 2 + (i + 1) * w - 0.10, 0.18, 0.66, -0.08, br=0.04) for i in range(fe)]; a.quader((W, 0.26, 0.06), 'eiche_q', T(0, -0.05, 0.72), fase=0.02)
def seiten(a): [(a.quader((0.36, 0.08, 3.2), 'eiche', T(sx * 1.53, 0.0, 0.78), fase=0.012), a.quader((0.13, 0.03, 3.0), 'schnitz_h', T(sx * 1.44, -0.05, 0.86), fase=0.01, grav=dict(b=0.13, h=1.0, z=0)), kasten(a, sx * 1.36 - 0.02, sx * 1.36 + 0.02, 0.03, 0.32, 0.78, 3.98, 'eiche', fase=0)) for sx in (-1, 1)]
PI = 0.40
def regal(name, saat, nr, liste, nische):
    a = Bau(name, saat, vorn=1, winkel=35); unterbau(a); seiten(a); kasten(a, -1.36, 1.36, 0.31, 0.34, 0.75, 4.06, 'dunkel', fase=0); kasten(a, -1.40, 1.40, -0.02, 0.34, 3.985, 4.03, 'eiche_q', fase=0); L = (-0.56, 0.56) if nische else None
    for k in range(8):
        z = 0.78 + k * PI; g = nische and k in (3, 4, 5)
        if k: [kasten(a, x0, x1, 0.0, 0.32, z - 0.035, z, 'eiche_q', fase=0.008) for x0, x1 in (((-1.36, -0.56), (0.56, 1.36)) if nische and k in (4, 5) else ((-1.36, 1.36),))]
        buecher(a, z, nr, liste, 0, 0.05, k, L if g else None)
    if nische:   # Bogennische in der Mitte für ein Schaustück
        bo = spitzbogen(0.50, 0.78 + 3 * PI, 2.65, 0.78 + 6 * PI - 0.05, 7); a.leiste(bo, [(0, 0.31), (0, -0.01), (0.02, -0.035), (0.07, -0.035), (0.09, 0.0), (0.09, 0.31)], 'eiche', glatt=False); a.leiste(bo, [(-0.004, 0.02), (-0.004, -0.04), (0.02, -0.045), (0.02, 0.0)], 'gold', glatt=False); [kasten(a, sx * 0.58 - 0.02, sx * 0.58 + 0.02, 0.02, 0.32, 0.78 + 3 * PI, 0.78 + 6 * PI - 0.03, 'eiche', fase=0) for sx in (-1, 1)]; a.wandloch(bo, -0.6, 0.6, 0.78 + 3 * PI, 0.78 + 6 * PI, 0.03, 'eiche'); a.scheibe([(x * 0.98, z) for x, z in bo], 0.30, 'deckenstern', uv=(-0.8, 1.6, 0.8, 3.2))
    kopfgesims(a, wapp=not nische)
regal('HB_Regal', 1, 0, B1[2], False); regal('HB_Regal_B', 2, 1, B2[2], True)
# ---- Türwand der Halle und großes Portal
def torwand(name, saat, w, k, s, br, rune=False):
    a = Bau(name, saat, vorn=1); bo = spitzbogen(w, 0, k, s, 10); aus = [(x * (w + br * 0.8) / w, z if z < k else k + (z - k) * (s + br * 0.8 - k) / (s - k)) for x, z in bo]; a.wandloch(aus, -W / 2, W / 2, 0, 3.98, 0.0, 'eiche'); bogenrahmen(a, bo, 0.0, br, 0.20, 'stein', tief=0.05)
    for sx in (-1, 1):
        x = sx * (w + br * 0.5); a.quader((br + 0.10, 0.34, 0.34), 'stein', T(x, -0.13, 0), fase=0.05); a.dreh([(0.085, 0.34), (0.085, 0.42), (0.062, 0.46), (0.058, k - 0.25), (0.075, k - 0.2), (0.11, k - 0.06), (0.11, k)], 'stein', 10, T(x, -0.24, 0)); a.quader((br + 0.08, 0.32, 0.09), 'stein', T(x, -0.12, k), fase=0.03); a.dreh([(0.075, 0), (0.085, 0.025), (0.075, 0.05)], 'gold', 10, T(x, -0.24, k - 0.27)); p = (W / 2 + w + br) / 2; b = W / 2 - w - br
        if b > 0.25: feld(a, p - b / 2 + 0.03, p + b / 2 - 0.12, 0.22, 1.10, 0.0, br=0.035); feld(a, p - b / 2 + 0.03, p + b / 2 - 0.12, 1.22, 2.6, 0.0, mat='eiche', br=0.035)
    a.quader((W, 0.05, 0.16), 'eiche_q', T(0, -0.025, 0), fase=0.015)
    if rune: [a.scheibe([(0.15 * math.cos(tau * i / 14), 0.15 * math.sin(tau * i / 14)) for i in range(14)], 0, 'ring', T(x, -0.215, z, 0, 0, 0)) for x, z in [(p.x, p.y) for p in (V((*bo[j], 0)).lerp(V((0, k * 0.8, 0)), -br * 0.32 / max(0.1, (V((*bo[j], 0)) - V((0, k * 0.8, 0))).length)) for j in (3, 6, 9, 11, 14, 17))]]; kopfgesims(a, 4.10)
    else:
        a.quader((2.10, 0.08, 0.52), 'eiche', T(0, -0.06, 3.38), fase=0.02); a.leiste([(-1.05, 3.38), (1.05, 3.38), (1.05, 3.90), (-1.05, 3.90)][::-1], [(0.02, -0.02), (0.02, -0.12), (-0.02, -0.14), (-0.055, -0.12), (-0.055, -0.08)], 'gold', zu_=True, glatt=False); [volute(a, sx * 1.13, -0.10, 3.62, 0.13, sx, dick=0.03) for sx in (-1, 1)]; kopfgesims(a, 3.98, False)
torwand('HB_Torwand', 3, 0.95, 2.0, 2.95, 0.24); torwand('HB_Portal', 4, 1.32, 2.45, 3.98, 0.30, True)
# ---- Fensterwand der Empore und schlichte Wand mit Tapete
from bau_teile import masswerk
a = Bau('HB_Fenster', 5, vorn=1); bo = spitzbogen(1.05, 0.80, 2.75, 3.86, 10); a.wandloch([(x * 1.12, z if z < 2.75 else 2.75 + (z - 2.75) * 1.1) for x, z in bo], -W / 2, W / 2, 0.70, 3.99, 0.0, 'eiche'); a.leiste(bo, [(0, 0.42), (0, 0.0), (0.05, 0.0), (0.05, 0.42)], 'stein', glatt=False); bogenrahmen(a, bo, 0.0, 0.22, 0.13, 'stein'); masswerk(a, 1.05, 0.80, 2.75, 3.86, 0.34); unterbau(a); [feld(a, sx * 1.47 - 0.14, sx * 1.47 + 0.14, 0.95, 2.4, 0.0, mat='eiche', br=0.03) for sx in (-1, 1)]; a.quader((2.3, 0.62, 0.06), 'eiche_q', T(0, 0.11, 0.745), fase=0.02); kopfgesims(a)
a = Bau('HB_Wand', 6, vorn=1); unterbau(a); a.quader((W, 0.05, 0.10), 'eiche_q', T(0, -0.02, 0.78), fase=0.015); kopfgesims(a); a = Bau('HB_Wand_T', 7, vorn=1); wandflaeche(a, -W / 2, W / 2, 0.80, 4.02, 'tapete')
# ---- Säule auf den Ecken, Konsole darüber
a = Bau('HB_Saeule', 8, vorn=1, dichte=0.95)
a.quader((0.56, 0.50, 0.16), 'stein', T(0, -0.15, 0), fase=0.04); a.quader((0.48, 0.44, 0.56), 'stein_f', T(0, -0.14, 0.14), fase=0.03, grav=dict(b=0.42, h=0.42, z=0.06)); a.quader((0.56, 0.50, 0.08), 'stein', T(0, -0.15, 0.68), fase=0.03)
a.dreh([(0.21, 0.76), (0.215, 0.80), (0.18, 0.86), (0.165, 0.92), (0.15, 3.55), (0.16, 3.60)], 'eiche', 12, T(0, -0.16, 0), kante=lambda i: 1.0 if i % 2 else 0.93); [a.dreh([(0.17, z), (0.195, z + 0.03), (0.17, z + 0.06)], 'gold', 12, T(0, -0.16, 0)) for z in (0.92, 2.2, 3.56)]
a.dreh([(0.155, 3.62), (0.17, 3.76), (0.25, 3.92), (0.27, 3.96)], 'gold', 12, T(0, -0.16, 0), kante=lambda i: 1.0 if i % 2 else 0.88); [a.rohr(kurve([(0.15 * math.cos(w), 0.15 * math.sin(w), 3.64), (0.20 * math.cos(w), 0.20 * math.sin(w), 3.80), (0.29 * math.cos(w), 0.29 * math.sin(w), 3.90), (0.28 * math.cos(w), 0.28 * math.sin(w), 3.82)], 2), [0.03, 0.045, 0.03, 0.01], 'gold', 4, T(0, -0.16, 0), flach=0.5) for w in (-pi / 2 + i * pi / 4 for i in range(-3, 4))]
a.quader((0.60, 0.54, 0.09), 'stein', T(0, -0.17, 3.96), fase=0.03); a.quader((0.50, 0.46, HS - 4.05), 'eiche_q', T(0, -0.15, 4.05), fase=0.03); a.quader((0.56, 0.54, 0.06), 'gold', T(0, -0.17, HS - 0.16), fase=0.02)
RUND = [(0.135 * math.cos(tau * i / 16), 4.255 + 0.135 * math.sin(tau * i / 16)) for i in range(16)]; a.scheibe(RUND, -0.39, 'deckenstern'); a.leiste(RUND, [(0.014, -0.37), (0.014, -0.41), (-0.014, -0.41), (-0.014, -0.37)], 'gold', zu_=True)   # Sternscheibe auf dem Kopfstück
SV = (EC - A) ; OBEN_UNTEN = [(x, y, z) for x in (-2, 0, 2) for y in (-1.0, -2.2, -4, -8, -14) for z in (1.6, -3.4, -2.0, 3.0)]
a = Bau('HB_Konsole', 9, augen=[(x, y, z - 5) for x in (-3, -1, 1, 3) for y in (-0.8, -2, -3.4, -6, -10) for z in (1.6, 2.4)]); L_ = 3.05   # Kragbalken unter der Empore, Oberkante z = 0
a.leiste([(0.18, -0.62), (0.60, -0.36), (1.4, -0.22), (L_ - 0.25, -0.17), (L_, -0.10), (L_, 0.0), (0.18, 0.0)][::-1], [(0, -0.09), (0, 0.09), (-0.02, 0.09), (-0.02, -0.09)], 'eiche', zu_=True, lage=T(0, 0, 0, -pi / 2), glatt=False)
P = [(0.18, -0.62), (0.60, -0.36), (1.4, -0.22), (L_ - 0.25, -0.17), (L_, -0.10), (L_, 0.0), (0.18, 0.0)]
for sx in (-1, 1): b = bmesh.new(); f = b.faces.new([b.verts.new((sx * 0.085, -x, z)) for x, z in (P if sx < 0 else P[::-1])]); bmesh.ops.triangulate(b, faces=[f]); a.nimm(b, 'eiche', None, 0.5)
a.rohr(kurve([(0, -0.40, -0.62), (0, -0.62, -0.60), (0, -1.05, -0.38), (0, -1.5, -0.24)], 4), [0.05, 0.055, 0.045, 0.03], 'gold', 6); a.dreh([(0.0, -0.14), (0.05, -0.10), (0.06, -0.04), (0.04, 0.0)], 'gold', 8, T(0, -L_ + 0.10, -0.12))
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
    y0, y1 = -0.10 - j * 1.0, -1.02 - j * 1.0; w0, w1 = tz(y0) / 2 - 0.06, tz(y1) / 2 - 0.06; a.scheibe([(-w0, y0), (w0, y0), (w1, y1), (-w1, y1)], 0, 'deckenstern', T(0, 0, -0.20, 0, pi / 2) @ T(0, 0, 0) @ M.Diagonal((1, 1, 1, 1)), uv=(-0.55, (y0 + y1) / 2 - 0.55, 0.55, (y0 + y1) / 2 + 0.55)); [a.quader((2 * w0 + 0.1, 0.09, 0.14), 'eiche_q', T(0, y, -0.30), fase=0.02) for y in ((y0 + 0.05, y1 - 0.045) if j == 2 else (y0 + 0.05,))]
a.quader((gi + 0.03, 0.10, 0.40), 'eiche_q', T(0, -dt + 0.05, -0.40), fase=0.015); a.quader((gi + 0.02, 0.03, 0.24), 'fries', T(0, -dt - 0.01, -0.33), fase=0, grav=dict(b=1.72, h=0.24, z=0)); [a.quader((gi + 0.04, 0.05, 0.03), 'gold', T(0, -dt - 0.015, z), fase=0.01) for z in (-0.36, -0.09)]; a.quader((gi + 0.05, 0.16, 0.05), 'eiche_q', T(0, -dt + 0.03, -0.035), fase=0.015)
BAL = [(0.034, 0.10), (0.034, 0.16), (0.018, 0.20), (0.040, 0.34), (0.046, 0.42), (0.020, 0.58), (0.016, 0.66), (0.030, 0.74), (0.030, 0.80)]
def gelaender(a, x0, x1, n): kasten(a, x0, x1, -0.05, 0.05, 0.02, 0.10, 'eiche_q', fase=0.015); kasten(a, x0, x1, -0.055, 0.055, 0.86, 0.95, 'eiche_q', fase=0.03); kasten(a, x0, x1, -0.03, 0.03, 0.80, 0.86, 'eiche_q', fase=0); [a.dreh(BAL, 'gold' if i % 3 == 1 else 'eiche', 7, T(x0 + (x1 - x0) * (i + 0.5) / n, 0, 0)) for i in range(n)]
gg = 2 * (GI + 0.10) * TA; a = Bau('HB_Gelaender', 11); gelaender(a, -gg / 2, gg / 2, 9)
def pfosten(a, L=T()): a.quader((0.15, 0.15, 0.98), 'eiche', L, fase=0.02); a.quader((0.19, 0.19, 0.06), 'eiche_q', L @ T(0, 0, 0.96), fase=0.02); a.dreh([(0.05, 1.02), (0.075, 1.06), (0.085, 1.12), (0.06, 1.18), (0.0, 1.21)], 'gold', 10, L); [a.quader((0.17, 0.17, 0.03), 'gold', L @ T(0, 0, z), fase=0.008) for z in (0.12, 0.80)]
a = Bau('HB_Pfosten', 12); pfosten(a)
# ---- Treppenstufe: 27 Stufen auf 56°, zwischen r = 8,15 und 9,65; _L steigt gegen, _R im Uhrzeigersinn (von oben gesehen)
DW, ST = math.radians(56 / 27), 5.0 / 27; bogen = lambda r, w, z=0: (r * math.sin(w), r * math.cos(w), z)
for nm, sg in (('L', -1), ('R', 1)):
    a = Bau('HB_Stufe_' + nm, 13, augen=[(r * math.sin(w), r * math.cos(w), z) for r in (7, 8.5, 9.3, 11, 5, 2) for w in (-0.5, -0.25, -0.1, 0.08, 0.25) for z in (-1.6, 0.4, 1.8, 3)]); v, h = -sg * DW / 2, sg * DW / 2
    def bogenplatte(r0, r1, w0, w1, z0, z1, mat, fase=0.01):
        u = [bogen(r0, w0)[:2], bogen(r1, w0)[:2], bogen((r0 + r1) / 2 * 0 + r1, w1)[:2], bogen(r0, w1)[:2]]; f = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(u, u[1:] + u[:1])); a.platte(u if f > 0 else u[::-1], z0, z1, mat, fase=fase, unten=True)
    bogenplatte(8.20, 9.60, v * 1.18, h, ST - 0.045, ST, 'eiche_q', 0.012); bogenplatte(8.22, 9.58, v, v + sg * 0.004, -0.02, ST - 0.04, 'eiche', 0); bogenplatte(8.48, 9.32, v * 1.2, h, ST, ST + 0.012, 'samt', 0.006); bogenplatte(8.48, 9.32, v * 1.2 - sg * 0.0012, v * 1.2, 0.0, ST + 0.010, 'samt', 0)
    def schraeg(r0, r1, z0, z1, mat):   # Balken, der mit der Treppe steigt
        b = bmesh.new(); V8 = [b.verts.new(bogen(r, w, z + dz)) for w, dz in ((v, 0), (h, ST)) for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1))]; [b.faces.new([V8[i] for i in q]) for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]; bmesh.ops.recalc_face_normals(b, faces=b.faces)
        c = sum((x.co for x in b.verts), V()) / 8; f0 = list(b.faces)[0]
        if (f0.calc_center_median() - c).dot(f0.normal) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
        a.nimm(b, mat, None, 0.4, glatt=False)
    for r in (8.15, 9.65): schraeg(r - 0.05, r + 0.05, -0.30, 0.20, 'eiche'); schraeg(r - 0.062, r + 0.062, 0.14, 0.18, 'gold'); schraeg(r - 0.045, r + 0.045, 0.98, 1.06, 'eiche_q'); schraeg(r - 0.025, r + 0.025, 0.93, 0.98, 'eiche_q'); [a.dreh([(q, z * 1.0 + 0.12) for q, z in BAL], 'gold' if k else 'eiche', 6, T(*bogen(r, w_), 0) if False else M.Translation(bogen(r, w_, ST * (0.5 + w_ / (sg * DW))))) for k, w_ in enumerate((v * 0.5, h * 0.5))]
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
    y0, y1 = RI + 0.1, RA; hw = lambda y: y * math.tan(BW / n); a.scheibe([(-hw(y0), y0), (hw(y0), y0), (hw(y1), y1), (-hw(y1), y1)], 0, 'eiche', L @ T(0, 0, -0.22, 0, pi / 2)); a.quader((0.09, RA - RI, 0.14), 'eiche', T(0, 0, 0, -(w - BW / n)) @ T(0, (RA + RI) / 2, -0.33), fase=0.02)
for sx in (-1, 1): L = T(0, 0, 0, -sx * BW); pfosten(a, L @ T(0, RI + 0.10, 0)); pfosten(a, L @ T(0, 8.10, 0)); a.quader((0.10, RA - RI, 0.40), 'eiche', L @ T(-sx * 0.05, (RA + RI) / 2, -0.40), fase=0.015); a.quader((0.10, 0.42, 0.09), 'eiche_q', L @ T(0, RI + 0.30, 0.86), fase=0.02); pfosten(a, L @ T(0, GI + 0.10, 0))
# ---- Kranz über der Empore, Kuppelrippen, Ringe, Auge
KH = 1.10; # gesehen von unten (Halle 8 m darunter, Museum und Sternwarte 2 bis 6 m) und von der Empore schräg herauf
KRANZ = [(d * math.sin(w), -0.5 - d * math.cos(w), z) for d in (0.8, 2.0, 4.5, 9.0, 16.0) for w in (-1.2, -0.6, -0.15, 0.3, 0.8, 1.2) for z in (-7.6, -5.0, -3.2, -2.0, -0.6)]
a = Bau('HB_Kranz', 16, vorn=1, augen=KRANZ, dichte=0.8)
a.quader((W, 0.30, 0.16), 'eiche_q', T(0, -0.10, 0), fase=0.03); a.quader((W, 0.10, 0.62), 'deckenstern', T(0, -0.02, 0.16), fase=0, grav=dict(b=0.62, h=0.62, z=0)); k = len(a.G)
for i in range(k - 6, k): a.G[i] = [((u - 0.5) + 0.5, v_) for u, v_ in a.G[i]]
[c for c in [(a.scheibe([(x + 0.25 * math.cos(tau * i / 16), 0.47 + 0.25 * math.sin(tau * i / 16)) for i in range(16)], -0.09, 'deckenstern'), a.leiste([(x + 0.25 * math.cos(tau * i / 16), 0.47 + 0.25 * math.sin(tau * i / 16)) for i in range(16)], [(0.02, -0.05), (0.02, -0.12), (-0.02, -0.12), (-0.02, -0.05)], 'gold', zu_=True)) for x in (-1.08, 0, 1.08)]]
a.leiste([(-W / 2, 0.76), (W / 2, 0.76)], [(0, 0), (0, -0.10), (0.05, -0.12), (0.08, -0.26), (0.16, -0.36), (0.22, -0.40), (0.34, -0.40), (0.34, 0.2)], 'eiche_q', glatt=False); a.quader((W, 0.03, 0.03), 'gold', T(0, -0.385, 0.99), fase=0.01); [a.quader((0.12, 0.20, 0.12), 'eiche', T(-W / 2 + W * (i + 0.5) / 12, -0.14, 0.72), fase=0.02) for i in range(12)]
kup = lambda p: (12.75 * math.cos(p), 8.0 * math.sin(p)); PH = [0.0, 0.16, 0.32, 0.48, 0.64, 0.80, 0.95, 1.10, 1.25, 1.422]; KA = lichteck(0, 11.5, -9.0, -4.0, 60)
a = Bau('HB_Rippe', 17, augen=[(x, y - EC, z) for x, y, z in KA], dichte=0.7); Q = [(EC - kup(p)[0], kup(p)[1]) for p in PH]; Q[0] = (Q[0][0], -0.1); LR = T(0, 0, 0, -pi / 2)
a.leiste(Q, [(0.16, -0.10), (-0.10, -0.12), (-0.18, -0.07), (-0.18, 0.07), (-0.10, 0.12), (0.16, 0.10)], 'eiche', lage=LR, glatt=False); a.leiste(Q, [(-0.17, -0.035), (-0.215, -0.02), (-0.215, 0.02), (-0.17, 0.035)], 'gold', lage=LR, glatt=False)
for nr, p in enumerate((0.40, 0.80, 1.14)):
    r, z = kup(p); a = Bau(f'HB_Ring{nr + 1}', 18 + nr, augen=KA, dichte=0.7); m = 4; P = [bogen(r / math.cos(0), -pi / 12 + pi / 6 * i / m, z) for i in range(m + 1)]; a.rohr(P, 0.085, 'eiche', 6, spitz=False); a.rohr([(x * (r - 0.09) / r, y * (r - 0.09) / r, q - 0.02) for x, y, q in P], 0.025, 'gold', 4, spitz=False); a.dreh([(0.0, -0.16), (0.07, -0.12), (0.10, -0.04), (0.06, 0.04)], 'gold', 8, T(0, r - 0.05, z))
r, z = kup(PH[-1]); a = Bau('HB_Auge', 22, augen=KA, dichte=0.8); a.dreh([(r - 0.16, -0.22), (r + 0.16, -0.18), (r + 0.18, 0.10), (r - 0.14, 0.12), (r - 0.18, 0.0), (r - 0.16, -0.22)][::-1], 'eiche', 24, T(0, 0, z), innen=False); a.dreh([(r - 0.17, -0.20), (r - 0.23, -0.12), (r - 0.17, -0.04)][::-1], 'gold', 24, T(0, 0, z), innen=True)
for i in range(8): w = tau * i / 8; a.rohr([(0.30 * math.cos(w), 0.30 * math.sin(w), z - 0.05), ((r - 0.12) * math.cos(w), (r - 0.12) * math.sin(w), z - 0.02)], [0.05, 0.035], 'gold', 5, spitz=False)
a.dreh([(0.0, -0.62), (0.05, -0.55), (0.10, -0.40), (0.26, -0.22), (0.34, -0.08), (0.30, 0.05), (0.0, 0.10)], 'gold', 12, T(0, 0, z), kante=lambda i: 1.0 if i % 2 else 0.86)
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
for sx in (-1, 1): a.quader((0.52, 0.95, 0.18), 'stein', T(sx * 1.30, -0.46, 0), fase=0.04); a.quader((0.42, 0.82, 1.35), 'stein_f', T(sx * 1.30, -0.41, 0.16), fase=0.04, grav=dict(b=0.40, h=0.40, z=0.45)); a.dreh([(0.10, 0.18), (0.12, 0.24), (0.075, 0.30), (0.07, 1.15), (0.10, 1.22), (0.14, 1.36)], 'stein', 10, T(sx * 1.02, -0.80, 0)); a.quader((0.50, 0.98, 0.10), 'stein', T(sx * 1.30, -0.48, 1.48), fase=0.03); [volute(a, sx * (1.30 + q), -0.90, 1.70, 0.12, sx, 'stein', 0.05) for q in (0,)]
bo = [(-w, 0)] + [(w * math.cos(pi - pi * i / 10), 1.05 + 0.42 * math.sin(pi * i / 10)) for i in range(11)] + [(w, 0)]; a.wandloch(bo, -1.12, 1.12, 0, 1.62, -0.72, 'stein'); a.leiste(bo, [(0, 0.05), (0, -0.74), (0.05, -0.80), (0.13, -0.80), (0.16, -0.72)], 'stein', glatt=False); a.quader((0.26, 0.20, 0.40), 'stein', T(0, -0.76, 1.36), fase=0.03, keil=(1.25, 1)); a.scheibe([(0.09 * math.cos(tau * i / 12), 1.57 + 0.09 * math.sin(tau * i / 12)) for i in range(12)], -0.875, 'gold')
a.scheibe([(x, z) for x, z in bo], 0.0, 'dunkel'); a.quader((2.0, 0.9, 0.04), 'dunkel', T(0, -0.42, 0), fase=0); a.quader((3.4, 1.06, 0.14), 'stein', T(0, -0.53, 1.66), fase=0.04); a.quader((3.2, 1.00, 0.05), 'gold', T(0, -0.51, 1.62), fase=0.015); a.quader((3.1, 1.6, 0.05), 'stein', T(0, -0.75, -0.02), fase=0.02)
a.quader((2.7, 0.42, 2.55), 'stein', T(0, -0.21, 1.80), fase=0.05); [a.quader((0.30, 0.52, 2.2), 'stein_h', T(sx * 1.22, -0.26, 1.80), fase=0.03, grav=dict(b=0.28, h=1.5, z=0.3)) for sx in (-1, 1)]; a.leiste([(-1.0, 1.92), (1.0, 1.92), (1.0, 3.72), (-1.0, 3.72)][::-1], [(0.05, -0.40), (0.05, -0.47), (0.0, -0.52), (-0.07, -0.50), (-0.09, -0.40)], 'gold', zu_=True, glatt=False); a.quader((3.0, 0.62, 0.12), 'stein', T(0, -0.31, 3.98), fase=0.04); a.quader((2.8, 0.54, 0.10), 'stein', T(0, -0.27, 4.10), fase=0.03); c = [(0.24 * math.cos(tau * i / 20), 4.06 + 0.24 * math.sin(tau * i / 20)) for i in range(20)]; a.scheibe(c, -0.66, 'wappen'); a.leiste(c, [(0.02, -0.5), (0.02, -0.70), (-0.03, -0.70), (-0.03, -0.64)], 'gold', zu_=True); a.quader((2.5, 0.40, 0.42), 'stein', T(0, -0.20, 4.20), fase=0.03)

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
