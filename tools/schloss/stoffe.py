# Gemeinsame Bilder und Stoffe der Schloss-Bausätze (bau.py, halle.py, moebel.py). Werkzeug dahinter: tools/arena/werk.py
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'arena'))
from werk import *
import zeichen as Z, numpy as np
from PIL import Image, ImageDraw, ImageFilter
_augen = Bau.augen
def augen(s): return [V(p) for p in s.mehr['augen']] if s.mehr.get('augen') else _augen(s)
Bau.augen = augen
R0 = random.Random(77)
def grav(name, b, h, fn, weich=1.2): q = Z.Blatt(b, h); fn(q); return bild(name, q.feld(weich))
def hexrgb(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def rausch2(h, b, zx, zy, saat=1):   # weiches Rauschen als Feld (kachelbar)
    r = np.random.RandomState(saat).rand(zy, zx); r = np.pad(r, ((0, 1), (0, 1)), mode='wrap'); im = Image.fromarray((r * 255).astype('uint8')).resize((b + b // zx, h + h // zy), Image.BICUBIC); return np.asarray(im, np.float32)[:h, :b] / 255

# ---- Ranken und Blüten (Schnitzwerk und Tapeten)
def blatt(q, x, y, g, w, br=None):   # Blatt der Länge g in Richtung w
    s = q.b / q.h; c, d = math.cos(w), math.sin(w); L = [(0, 0), (0.35, 0.22), (0.7, 0.18), (1, 0), (0.7, -0.18), (0.35, -0.22)]; P = [(x + (u * c - v * d) * g, y + s * (u * d + v * c) * g) for u, v in kurve2(L)]
    q.flaeche(P) if br is None else q.linie(P, br, zu=True)
def kurve2(L, n=5):
    A = []; k = len(L)
    for i in range(k):
        a, b, c, d = (V((*L[(i + j) % k], 0)) for j in (-1, 0, 1, 2)); A += [tuple((0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))[:2]) for t in (j / n for j in range(n))]
    return A
def ranke_feld(q):   # Füllung eines geschnitzten Feldes: Mittelblüte, vier Schnecken, Blätter
    s = q.b / q.h
    for k in range(8): blatt(q, 0.5 + 0.035 * math.cos(tau * k / 8), 0.5 + s * 0.035 * math.sin(tau * k / 8), 0.12, tau * k / 8)
    q.kreis(0.5, 0.5, 0.05, 0.012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = 0.5 + sx * 0.25, 0.5 + sy * 0.24; P = Z.spirale(cx, cy, 0.15, 1.6, math.atan2(-sy, -sx), sx * sy, seite=s); q.linie(P, 0.022); q.linie([P[-1], (0.5 + sx * 0.05, 0.5 + sy * 0.05 * s)], 0.022)
            for j in range(5): i = int(len(P) * (0.45 + 0.13 * j)); i = min(i, len(P) - 2); w = math.atan2((P[i + 1][1] - P[i][1]) / s, P[i + 1][0] - P[i][0]); blatt(q, *P[i], 0.075, w - sx * sy * 1.0)
            blatt(q, 0.5 + sx * 0.42, 0.5 + sy * 0.40, 0.08, math.atan2(sy, sx))
def ranke_hoch(q):   # senkrechte Ranke für Pfosten
    n = 5
    P = [(0.5 + 0.20 * math.sin(tau * t * n / 2), t) for t in (i / 160 for i in range(161))]; q.linie(P, 0.05)
    for i in range(n * 2): t = (i + 0.5) / (n * 2); sx = 1 if math.sin(tau * t * n / 2) > 0 else -1; x = 0.5 + 0.2 * math.sin(tau * t * n / 2); blatt(q, x, t, 0.36, -0.7 if sx < 0 else pi + 0.7); blatt(q, x, t, 0.22, pi * 0.8 if sx < 0 else 0.2 * pi); q.kreis(0.5 - sx * 0.27, t, 0.05)
def damast(q):   # kachelbares Damastmuster (zwei versetzte Reihen)
    s = q.b / q.h
    def motiv(x, y, g):
        P = [(0, -0.50), (0.10, -0.36), (0.22, -0.20), (0.17, 0.0), (0.24, 0.14), (0.10, 0.28), (0, 0.44), (-0.10, 0.28), (-0.24, 0.14), (-0.17, 0.0), (-0.22, -0.20), (-0.10, -0.36)]; q.linie([(x + u * g, y + s * v * g) for u, v in kurve2(P)], 0.007, zu=True)
        for w in (-pi / 2, -pi / 2 - 0.75, -pi / 2 + 0.75, pi / 2, pi / 2 - 0.8, pi / 2 + 0.8): blatt(q, x + 0.03 * g * math.cos(w), y + s * 0.03 * g * math.sin(w), 0.17 * g, w)
        for sx in (-1, 1):
            q.linie(Z.spirale(x + sx * 0.31 * g, y + s * 0.30 * g, 0.10 * g, 1.4, -pi / 2, sx, seite=s), 0.007); q.linie(Z.spirale(x + sx * 0.33 * g, y - s * 0.28 * g, 0.08 * g, 1.3, pi / 2, -sx, seite=s), 0.007); blatt(q, x + sx * 0.36 * g, y, 0.12 * g, 0 if sx > 0 else pi)
        q.kreis(x, y - s * 0.60 * g, 0.018 * g)
    for i in range(-1, 3):
        for j in range(-1, 4): motiv(i * 0.5 + (0.25 if j % 2 else 0), j * 0.30 + 0.05, 0.42)
def sternbild(q):   # Deckenfeld: Stern in Rosette mit kleinen Sternen
    for k in range(16): a = tau * k / 16; l = 0.40 if k % 2 == 0 else 0.25; b_ = tau / 40; q.flaeche([(0.5 + l * math.cos(a), 0.5 + l * math.sin(a)), (0.5 + 0.13 * math.cos(a + b_ * 1.4), 0.5 + 0.13 * math.sin(a + b_ * 1.4)), (0.5, 0.5), (0.5 + 0.13 * math.cos(a - b_ * 1.4), 0.5 + 0.13 * math.sin(a - b_ * 1.4))])
    q.kreis(0.5, 0.5, 0.455, 0.012); q.kreis(0.5, 0.5, 0.10, 0.02, 0); q.kreis(0.5, 0.5, 0.06)
    r = random.Random(5)
    for sx in (0, 1):
        for sy in (0, 1): [q.kreis(abs(sx - r.uniform(0.03, 0.13)), abs(sy - r.uniform(0.03, 0.13)), r.uniform(0.006, 0.014)) for _ in range(5)]
def zahnfries(q): [q.linie([(0, y), (1, y)], 0.006) for y in (0.1, 0.9)]; Z.flechtband(q, 0.5, 0.46, 12, 0.014)
def krone_mond(q):   # Wappen des Schlosses: Halbmond mit Stern und Kranz
    q.kreis(0.5, 0.5, 0.46, 0.03); q.flaeche([(0.5 + 0.30 * math.cos(a), 0.5 + 0.30 * math.sin(a)) for a in (tau * i / 60 for i in range(61))]); q.kreis(0.60, 0.44, 0.245, None, 0)
    for k in range(10): a = tau * k / 10 - pi / 2; b_ = a + tau / 20; q.flaeche([(0.615 + 0.15 * math.cos(a), 0.44 + 0.15 * math.sin(a)), (0.615 + 0.065 * math.cos(b_), 0.44 + 0.065 * math.sin(b_)), (0.615, 0.44), (0.615 + 0.065 * math.cos(b_ - tau / 10), 0.44 + 0.065 * math.sin(b_ - tau / 10))]) if k % 2 == 0 else None
def runenring(q): q.kreis(0.5, 0.5, 0.46, 0.022); q.kreis(0.5, 0.5, 0.30, 0.016); [Z.rune(q, i * 5 + 2, 0.5 + 0.38 * math.cos(tau * i / 8), 0.5 + 0.38 * math.sin(tau * i / 8), 0.11, 0.016, dreh=tau * i / 8 + pi / 2) for i in range(8)]; [q.linie([(0.5 + 0.28 * math.cos(tau * i / 3 - pi / 2), 0.5 + 0.28 * math.sin(tau * i / 3 - pi / 2)), (0.5 + 0.28 * math.cos(tau * (i + 1) / 3 - pi / 2), 0.5 + 0.28 * math.sin(tau * (i + 1) / 3 - pi / 2))], 0.018) for i in range(3)]; q.kreis(0.5, 0.5, 0.07)
G_FELD, G_HOCH, G_DAMAST = grav('g_feld', 768, 768, ranke_feld), grav('g_hoch', 256, 1536, ranke_hoch), grav('g_damast', 1536, 1840, damast, 0.8)
G_DECKE, G_FRIES, G_WAPPEN, G_RING = grav('g_decke', 768, 768, sternbild), grav('g_fries', 1792, 256, zahnfries), grav('g_wappen', 512, 512, krone_mond), grav('g_ring', 512, 512, runenring)

# ---- Böden und Bücher als gemalte Bilder (Farbe und Höhe)
def fischgrat(px=1024, br=8, lang=5):   # Fischgrät-Parkett, kachelbar; br Dielen je Kante
    y, x = np.mgrid[0:px, 0:px].astype(np.float32); f = br / px; u, v = x * f, y * f; F = np.zeros((px, px, 3), np.float32); H = np.ones((px, px), np.float32); L = 4
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); k = (iu - iv) % (2 * L); quer = k < L   # klassisches Muster: Diele waagerecht oder senkrecht
    start = np.where(quer, iu - k, iv - (2 * L - 1 - k)); reihe = np.where(quer, iv, iu); l = np.where(quer, u - start, v - start); b = np.where(quer, v - iv, u - iu)
    idd = ((start % br) * 131 + (reihe % br) * 977 + quer * 7919) % 4096; ton = np.random.RandomState(3).rand(4096)[idd]; m1 = rausch2(px, px, 8, 160, 5); m2 = rausch2(px, px, 160, 8, 6); mas = np.where(quer, m1, m2); gr = rausch2(px, px, 40, 40, 8)
    t = np.clip(0.18 + 0.52 * ton + 0.30 * (mas - 0.5) + 0.16 * (gr - 0.5), 0, 1)[..., None]; A, B, C = (np.array(hexrgb(c), np.float32) / 255 for c in ('4a2a14', '8a5630', 'bd8850')); F = np.where(t < 0.5, A + (B - A) * t * 2, B + (C - B) * (t * 2 - 1))
    ab = np.minimum(np.minimum(b, 1 - b), np.minimum(l, L - l)); fug = np.clip(ab / 0.05, 0, 1); F = F * (0.32 + 0.68 * fug[..., None]); H = fug * (0.75 + 0.25 * ton) - 0.12 * (1 - mas); return F, H
def fliesenbild(px=1024):   # vier Zementfliesen mit Stern, dunkelblau, creme, ocker
    q = Z.Blatt(px, px, 2); q2 = Z.Blatt(px, px, 2); q3 = Z.Blatt(px, px, 2)
    for i in range(2):
        for j in range(2):
            x, y = 0.25 + 0.5 * i, 0.25 + 0.5 * j
            for k in range(8): a = tau * k / 8; w = tau / 16; q.flaeche([(x + 0.19 * math.cos(a), y + 0.19 * math.sin(a)), (x + 0.085 * math.cos(a + w), y + 0.085 * math.sin(a + w)), (x, y), (x + 0.085 * math.cos(a - w), y + 0.085 * math.sin(a - w))])
            q2.kreis(x, y, 0.232, 0.012); q2.kreis(x, y, 0.045)
            for sx in (-1, 1):
                for sy in (-1, 1): q2.flaeche([(x + sx * 0.25, y + sy * 0.25), (x + sx * 0.16, y + sy * 0.25), (x + sx * 0.205, y + sy * 0.205), (x + sx * 0.25, y + sy * 0.16)]); q.kreis(x + sx * 0.25, y + sy * 0.25, 0.03)
    for i in range(3): q3.linie([(i / 2, 0), (i / 2, 1)], 0.006); q3.linie([(0, i / 2), (1, i / 2)], 0.006)
    a, b, c = (z.feld(0.7)[..., None] for z in (q, q2, q3)); n = rausch2(px, px, 60, 60, 4)[..., None]; g = rausch2(px, px, 6, 6, 9)[..., None]; C = lambda h: np.array(hexrgb(h), np.float32) / 255
    F = C('23344f') * (1 - a) + C('dccfae') * a; F = F * (1 - b) + C('b9853c') * b; F = F * (0.80 + 0.24 * n + 0.14 * (g - 0.5)); F = F * (1 - 0.8 * c); return F, (1 - c[..., 0]) * (0.8 + 0.1 * a[..., 0]) - 0.08 * n[..., 0]
def plattenbild(px=1024, B='7d7466', saat=2):   # unregelmäßige Steinplatten, kachelbar
    r = np.random.RandomState(saat); P = np.stack([(np.arange(16) % 4 + 0.5 + r.uniform(-0.30, 0.30, 16)) / 4, (np.arange(16) // 4 + 0.5 + r.uniform(-0.30, 0.30, 16)) / 4], 1); y, x = np.mgrid[0:px, 0:px].astype(np.float32) / px; w = (rausch2(px, px, 30, 30, 3) - 0.5) * 0.012; D = []
    for p in P: dx = np.abs(x + w - p[0]); dy = np.abs(y - w - p[1]); D.append(np.maximum(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)) * 0.6 + 0.4 * np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)))
    D = np.stack(D); I = D.argmin(0); S = np.sort(D, 0); fug = np.clip((S[1] - S[0]) / 0.014, 0, 1); ton = r.rand(16)[I]; n = rausch2(px, px, 90, 90, 6); g = rausch2(px, px, 9, 9, 7); b = np.array(hexrgb(B), np.float32) / 255
    f = (0.70 + 0.42 * ton + 0.30 * (n - 0.5) + 0.35 * (g - 0.5)) * (0.30 + 0.70 * fug); F = b * f[..., None] * (1 + np.stack([0.10 * (ton - 0.5), 0 * ton, -0.14 * (ton - 0.5)], 2)); return np.clip(F, 0, 1), fug * (0.8 + 0.2 * ton) - 0.15 * n
def buecherbild(saat, reihen=8, px=2048, breit=2.72, hoch=0.355):   # je Reihe eine Zeile Buchrücken; dazu die Liste der Bücher (Reihe, x0, x1, Höhe, Zeile) in Metern
    r = random.Random(saat); zh = px // reihen; im = Image.new('RGB', (px, px), (18, 12, 9)); d = ImageDraw.Draw(im); hi = Image.new('L', (px, px), 0); dh = ImageDraw.Draw(hi); L = []; pm = px / breit; FA = ['5c1a1a', '7a2a1c', '26375e', '1d4a4a', '2f5230', '4a3260', '6b4a24', '8a6a3a', '3a2418', '274a3a', '7a5a50', '20242e', '94703c', '5a2440', '34506a']
    for z in range(reihen):
        x = 0.0
        while x < breit - 0.03:
            serie = r.random() < 0.28; w = r.uniform(0.026, 0.064); h = r.uniform(0.70, 0.97) * hoch; c = hexrgb(r.choice(FA)); n = r.randint(4, 7) if serie else 1; art = r.randint(0, 4)
            if r.random() < 0.035: x += r.uniform(0.05, 0.12); continue
            for _ in range(n):
                if x + w > breit: break
                x0, x1 = x * pm, (x + w - 0.0015) * pm; y1 = (z + 1) * zh - 1; y0 = y1 - h / hoch * (zh - 2); m = (x0 + x1) / 2; hw = (x1 - x0) / 2; t = r.uniform(0.85, 1.15)
                for px_ in range(int(x0), int(x1) + 1): u = min(1, abs(px_ - m) / hw); s = (1.18 - 0.62 * u ** 2.4) * t; d.line([(px_, y0), (px_, y1)], fill=tuple(min(255, int(q * s)) for q in c)); dh.line([(px_, y0), (px_, y1)], fill=int(255 * (1 - 0.85 * u ** 2.2)))
                go = (222, 178, 92); hb = lambda f, b, ff=go: d.rectangle((x0 + 2, y1 - (y1 - y0) * f - b, x1 - 2, y1 - (y1 - y0) * f), fill=ff)
                if art in (0, 1, 3): [hb(f, 4) for f in (0.12, 0.88)]
                if art in (1, 2): [hb(f, 3) for f in (0.20, 0.80)]; [dh.rectangle((x0, y1 - (y1 - y0) * f - 5, x1, y1 - (y1 - y0) * f + 5), fill=255) for f in (0.35, 0.5, 0.65)]
                if art in (0, 2): d.rectangle((x0 + 3, y1 - (y1 - y0) * 0.72, x1 - 3, y1 - (y1 - y0) * 0.55), fill=tuple(int(q * 0.45) for q in c)); [d.line([(x0 + hw * 0.5, y), (x1 - hw * 0.5, y)], fill=go, width=2) for y in (y1 - (y1 - y0) * 0.68, y1 - (y1 - y0) * 0.60)]
                if art == 3: q = hw * 0.55; yy = y1 - (y1 - y0) * 0.5; d.polygon([(m, yy - q * 1.6), (m + q, yy), (m, yy + q * 1.6), (m - q, yy)], outline=go, fill=tuple(int(k * 0.6) for k in c))
                if art == 4: [hb(f, 2) for f in (0.3, 0.33, 0.67, 0.70)]
                L.append((z, x, x + w - 0.0015, h)); x += w
    n = rausch2(px, px, 256, 64, saat)[..., None]; return np.asarray(im, np.float32) / 255 * (0.84 + 0.32 * n), np.asarray(hi.filter(ImageFilter.GaussianBlur(1.0)), np.float32) / 255, L

# ---- Stoffe
hz = dict(stueck=0.32, koerner=0.3, kante=('d8a468', 0.55), kantenweite=0.022, fuge=('120804', 0.85), fugenweite=0.35, relief=0.45, tiefe=0.02, ader=('1c0d06', 0.05, 0.55, 1.4)); EI = [(0, '2c170b'), (0.4, '51301a'), (0.75, '774b28'), (1, '99683a')]
def eiche(): stoff('eiche', EI, 1.5, streck=(2.4, 2.4, 0.30), **hz)
def eiche_q(): stoff('eiche_q', EI, 1.5, streck=(0.30, 2.4, 2.4), **hz)
def schnitz(): stoff('schnitz', EI, 1.5, streck=(2.4, 2.4, 0.4), **{**hz, 'relief': 0.7, 'tiefe': 0.03, 'gravur': dict(bild=G_FELD, farbe='c08a48', tiefe=-1.1, deck=0.55)})
def schnitz_h(): stoff('schnitz_h', EI, 1.5, streck=(2.4, 2.4, 0.4), **{**hz, 'relief': 0.7, 'tiefe': 0.03, 'gravur': dict(bild=G_HOCH, farbe='cf9a54', tiefe=-1.1, deck=0.6)})
def fries(): stoff('fries', EI, 1.5, streck=(0.4, 2.4, 2.4), **{**hz, 'gravur': dict(bild=G_FRIES, farbe='e2b566', tiefe=-1.0, deck=0.9)})
def tapete(): stoff('tapete', [(0, 'a59f95'), (0.5, 'b2aca2'), (1, 'beb8ae')], 3.0, stueck=0.0, koerner=0.5, kante=('ffffff', 0.1), fuge=('3a332c', 0.55), fugenweite=0.35, relief=0.25, tiefe=0.006, gravur=dict(bild=G_DAMAST, farbe='f6efe0', tiefe=-0.7, deck=0.85))
def gold(): stoff('gold', [(0, '7a4c14'), (0.5, 'c08a30'), (1, 'eac468')], 1.6, stueck=0.12, kante=('fff0b8', 0.85), kantenweite=0.02, fuge=('2a1606', 0.8), fugenweite=0.25, glanz=('ffe6a0', 0.7, '5c360e'), relief=0.35, tiefe=0.015)
def eisen(): stoff('eisen', [(0, '1c1a1c'), (0.5, '38343a'), (1, '625c60')], 2.2, stueck=0.2, kante=('c8bcb0', 0.7), kantenweite=0.02, fuge=('040304', 0.8), fugenweite=0.25, glanz=('8c8488', 0.45, '0c0a0c'), relief=0.5, tiefe=0.015)
SA = dict(stueck=0.22, kante=('fff2d8', 0.5), kantenweite=0.03, fuge=('241a12', 0.8), fugenweite=0.45, relief=0.55, tiefe=0.025); SG = [(0, '776a58'), (0.4, '958670'), (0.75, 'b0a088'), (1, 'c9bba2')]
def stein(): stoff('stein', SG, 1.2, ader=('6a5c4a', 0.025, 0.35, 0.9), **SA)
def stein_f(): stoff('stein_f', SG, 1.2, **{**SA, 'gravur': dict(bild=G_FELD, farbe='6a5a46', tiefe=0.9, deck=0.5)})
def stein_h(): stoff('stein_h', SG, 1.2, **{**SA, 'gravur': dict(bild=G_HOCH, farbe='6a5a46', tiefe=0.9, deck=0.5)})
def dunkel(): stoff('dunkel', [(0, '191420'), (0.5, '2a2432'), (1, '40384a')], 1.4, stueck=0.15, kante=('a89cb8', 0.4), fuge=('050308', 0.8), relief=0.4, tiefe=0.02)
def deckenstern(): stoff('deckenstern', [(0, '101f4a'), (0.5, '182c62'), (1, '24407e')], 1.4, stueck=0.1, kante=('8aa4e0', 0.2), fuge=('02040e', 0.8), fugenweite=0.3, relief=0.4, tiefe=0.015, gravur=dict(bild=G_DECKE, farbe='eec468', tiefe=-0.7, glut='2a1c08', deck=0.95))
def wappen(): stoff('wappen', [(0, '101f4a'), (0.5, '182c62'), (1, '24407e')], 1.4, kante=('8aa4e0', 0.3), fuge=('02040e', 0.8), relief=0.5, tiefe=0.02, gravur=dict(bild=G_WAPPEN, farbe='f2ca70', tiefe=-0.9, glut='3a2808', deck=0.95))
def ring(): stoff('ring', [(0, '191420'), (1, '34283e')], 1.4, kante=('b8a8d0', 0.4), fuge=('050308', 0.8), relief=0.5, tiefe=0.02, gravur=dict(bild=G_RING, farbe='b8ecff', tiefe=0.8, glut='3aa8e8', deck=0.95))
def samt(): stoff('samt', [(0, '4a0c18'), (0.5, '7c1626'), (1, 'a02c3a')], 2.0, stueck=0.08, kante=('e88a90', 0.4), fuge=('180208', 0.8), relief=0.5, tiefe=0.02)
def stofft(): stoff('stofft', [(0, '9c968e'), (0.5, 'bcb6ae'), (1, 'd8d2ca')], 2.4, stueck=0.06, kante=('ffffff', 0.35), fuge=('2a241e', 0.8), relief=0.6, tiefe=0.02)   # heller Stoff, den das Spiel einfärbt
def papier(): stoff('papier', [(0, 'b89c6c'), (0.5, 'd8c090'), (1, 'eedcb0')], 4.0, streck=(1, 0.2, 6), stueck=0.2, kante=('fff4d8', 0.3), fuge=('3a2410', 0.7), relief=0.3, tiefe=0.008)
def lampe(): stoff('lampe', [(0, 'ffb850'), (1, 'fff0b8')], 2.0, glut=('ff9830', 'ffe098'), fuge=('301808', 0.4))
def boden_stoffe():
    F, H = fischgrat(); stoff('parkett', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0), fuge=('0c0602', 0.4), relief=0.5, tiefe=0.012, gemaelde=dict(farbe=buntbild('f_park', F), hoehe=bild('h_park', H), tiefe=1.4, rand='REPEAT'))
    F, H = fliesenbild(); stoff('fliese', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0), fuge=('0c0602', 0.4), relief=0.4, tiefe=0.012, gemaelde=dict(farbe=buntbild('f_flie', F), hoehe=bild('h_flie', H), tiefe=1.4, rand='REPEAT'))
    F, H = plattenbild(); stoff('platten', EI, 1.0, stueck=0, koerner=0, kante=('ffffff', 0), fuge=('0c0602', 0.4), relief=0.6, tiefe=0.03, gemaelde=dict(farbe=buntbild('f_plat', F), hoehe=bild('h_plat', H), tiefe=1.4, rand='REPEAT'))

# ---- Formen, die mehrere Bausätze brauchen (Schauseite nach -y)
def feld(a, x0, x1, z0, z1, y, mat='schnitz', holz='eiche', br=0.05, vor=0.035, wulst='gold'):   # gerahmtes Füllungsfeld; y = Fläche der Wand
    b, h = x1 - x0, z1 - z0; x = (x0 + x1) / 2; P = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)][::-1]; a.leiste(P, [(0, y + 0.02), (0, y - vor * 0.6), (-br * 0.35, y - vor), (-br * 0.75, y - vor * 0.8), (-br, y - vor * 0.1), (-br, y + 0.02)], holz, zu_=True, glatt=False)
    if wulst: a.leiste([(x0 + br, z0 + br), (x1 - br, z0 + br), (x1 - br, z1 - br), (x0 + br, z1 - br)][::-1], [(0.004, y + 0.01), (0.004, y - 0.014), (-0.012, y - 0.014), (-0.012, y + 0.01)], wulst, zu_=True, glatt=False)
    f = br + 0.05; bb, hh = b - 2 * f, h - 2 * f; g = min(bb, hh); a.quader((bb, 0.03, hh), mat, T(x, y - 0.004, z0 + f), fase=0.02, grav=dict(b=g, h=g, z=(hh - g) / 2))
def wandflaeche(a, x0, x1, z0, z1, mat, y=0.0, n=4, uv=(2.0, 2.4)):   # ebene Wandfläche mit Bildlage in Metern (kachelt), unterteilt für das Eckenlicht
    b = bmesh.new(); l = b.loops.layers.uv.new('G'); nz_ = max(1, round((z1 - z0) / 0.6)); X = [[b.verts.new((x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * j / nz_)) for i in range(n + 1)] for j in range(nz_ + 1)]
    for j in range(nz_):
        for i in range(n):
            f = b.faces.new((X[j][i], X[j][i + 1], X[j + 1][i + 1], X[j + 1][i]))
            for q in f.loops: q[l].uv = (q.vert.co.x / uv[0] + 0.5, (q.vert.co.z - 1.25) / uv[1])
    return a.nimm(b, mat, None, 0.5)
def gbild(a, uv=(2.0, 2.4)):   # letzte Fläche (wandloch) bekommt dieselbe Bildlage in Metern
    n = a._n0
    for i in range(n, len(a.F)): a.G[i] = [(a.P[j].x / uv[0] + 0.5, (a.P[j].z - 1.25) / uv[1]) for j in a.F[i]]
def merk(a): a._n0 = len(a.F); return a
def bogenrahmen(a, bo, y=0.0, breit=0.2, vor=0.12, mat='stein', gold_=True, tief=0.12):   # Rahmen um eine Bogenöffnung
    a.leiste(bo, [(0.0, y + tief), (0.0, y - vor * 0.55), (0.03, y - vor), (breit * 0.55, y - vor), (breit * 0.72, y - vor * 0.62), (breit * 0.9, y - vor * 0.62), (breit, y - vor * 0.35), (breit, y + 0.02)], mat, glatt=False)
    if gold_: a.leiste(bo, [(breit * 0.55, y - vor * 0.6), (breit * 0.55, y - vor - 0.012), (breit * 0.66, y - vor - 0.012), (breit * 0.68, y - vor * 0.6)], 'gold', glatt=False)
def volute(a, x, y, z, r, sx=1, mat='gold', dick=0.05): P = [(x + sx * r * 0.9 * (1 - t) * math.cos(t * tau * 1.4) - 0 * r, y, z + r * 0.9 * (1 - t) * math.sin(t * tau * 1.4)) for t in (i / 14 for i in range(14))]; a.rohr(P, [dick * (1 - 0.55 * i / 13) for i in range(14)], mat, 5)
def boden(a, x0, x1, y0, y1, mat, n=4, kachel=2.0, z=0.0):
    b = bmesh.new(); l = b.loops.layers.uv.new('G'); X = [[b.verts.new((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / n, z)) for i in range(n + 1)] for j in range(n + 1)]
    for j in range(n):
        for i in range(n):
            f = b.faces.new((X[j][i], X[j][i + 1], X[j + 1][i + 1], X[j + 1][i]))
            for q in f.loops: q[l].uv = (q.vert.co.x / kachel, q.vert.co.y / kachel)
    return a.nimm(b, mat, None, 0.5)
def stelle(name, *l):   # Kopie eines Bausteins für ein Probebild
    b = next(b for b in BAUTEN if b.name == name); o = bpy.data.objects.new(name + '_p', b.o.data); o.matrix_world = l[0] if l and isinstance(l[0], M) else T(*l); SC.collection.objects.link(o); return o
def probe(datei, fn, von, nach, b=1000, h=640, proben=6, brenn=24):   # schnelles Probebild: nur Grundfarbe und Himmelslicht
    SC.cycles.max_bounces = 1; SC.cycles.diffuse_bounces = 0
    for m in STOFFE.values(): weg(m, 1)
    for x in BAUTEN: x.o.hide_render = True
    fn(); foto(f'{ZIEL}/{datei}', von, nach, b, h, proben, brenn)
def fertig(gruppe, datei, kante=4096, namen=None, probe_=None):
    WAS = sys.argv[1] if len(sys.argv) > 1 else 'schau'; NUR = os.environ.get('NUR'); NUR = NUR.split(',') if NUR else None
    if NUR and WAS in ('schau', 'zahl'): BAUTEN[:] = [b for b in BAUTEN if b.name in NUR]
    for b in BAUTEN: b.netz()
    zaehle()
    if WAS == 'zahl': return
    if WAS == 'probe': licht(2.0, ('d8c0a0', 0.8)); SC.render.threads = 4; probe_()
    elif WAS == 'schau': licht(2.2, ('c8c0b8', 0.9)); bogenfoto(f'{ZIEL}/{datei}_schau{os.environ.get("NR", "")}.jpg', spalten=int(os.environ.get('SP', '4')), b=int(os.environ.get('B', '1600')), h=int(os.environ.get('H', '1000')), abstand=float(os.environ.get('AB', '0.8')), proben=int(os.environ.get('PR', '16')))
    else: K_ = int(os.environ.get('BILD', kante)); B_ = backe(gruppe, K_, rand=max(3, K_ // 700)); ausgabe(gruppe, B_, datei)
