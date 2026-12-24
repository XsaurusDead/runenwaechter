# Böden der Kampfarenen als gemalte Höhenfelder (numpy): ein Sektor in Polarkoordinaten (abwechselnd gespiegelt rundum gelegt, darum ohne Nähte)
# und ein Mittelbild. Ergebnis je Arena: <name>_farbe/_relief/_glut (PNG, 2048²). Aufteilung: links Sektor 1024×2048 (u = Winkel, v = Radius, außen oben),
# rechts oben Mittelbild 1024×1024, rechts unten ein Zusatzbild (Stufen, Teppich …). Aufruf: python3 boden.py 1 [2 3 …]
import sys, os, math, numpy as np
from PIL import Image
from scipy import ndimage as nd
import zeichen as Z
ZIEL = os.environ.get('ZIEL', '/tmp/claude-0/s/960853017375/scratchpad/bl/aus'); pi, tau = math.pi, math.tau
F = np.float32
def lin(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], F)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): t = t[..., None] if np.ndim(a) == 3 or np.ndim(b) in (1, 3) else t; return a * (1 - t) + b * t
_T = np.random.default_rng(7).random((8, 256, 256)).astype(F)
def rausch(x, y, s=0):   # Wertrauschen, 1 Zelle = 1 Einheit
    t = _T[s % 8]; o = (s * 57) % 256; xi, yi = np.floor(x), np.floor(y); fx, fy = (x - xi).astype(F), (y - yi).astype(F); fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10); a = xi.astype(np.int64) + o & 255; b = yi.astype(np.int64) + o * 3 & 255; a1, b1 = a + 1 & 255, b + 1 & 255
    return (t[b, a] * (1 - fx) + t[b, a1] * fx) * (1 - fy) + (t[b1, a] * (1 - fx) + t[b1, a1] * fx) * fy
def fbm(x, y, okt=5, s=0, rau=0.5): v = 0; g = 1; w = 0; [(v := v + g * rausch(x * 2 ** k * 1.03 ** k, y * 2 ** k * 1.03 ** k, s + k * 3), w := w + g, g := g * rau) for k in range(okt)]; return v / w
def zellen(x, y, s=0, z=1.0):   # Voronoi: Abstand zum nächsten Punkt, Abstand zur Zellgrenze, Zufallszahl der Zelle
    xi, yi = np.floor(x), np.floor(y); d1 = np.full(x.shape, 9, F); d2 = d1.copy(); nr = np.zeros(x.shape, F)
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            a, b = (xi + i).astype(np.int64) + s * 31 & 255, (yi + j).astype(np.int64) + s * 17 & 255; d = np.hypot(xi + i + 0.5 + (_T[(s + 1) % 8][b, a] - 0.5) * z - x, yi + j + 0.5 + (_T[(s + 2) % 8][b, a] - 0.5) * z - y).astype(F); n = _T[(s + 3) % 8][b, a]; neu = d < d1; d2 = np.where(neu, d1, np.minimum(d2, d)); nr = np.where(neu, n, nr); d1 = np.where(neu, d, d1)
    return d1, d2 - d1, nr

class Feld:
    """Rechenfeld in Metern: x, y Weltlage (für Rauschen), r Radius, bogen = Winkel, px = Bildpunkte je Meter in beiden Richtungen"""
    def __init__(s, art, b, h, R=None, r0=0.0, alpha=None, halb=None):
        s.b, s.h, s.art = b, h, art; u, v = (np.arange(b, dtype=F) + 0.5) / b, 1 - (np.arange(h, dtype=F) + 0.5) / h
        if art == 'polar': s.a, s.r = np.meshgrid(u * alpha, r0 + v * (R - r0)); s.alpha = alpha; s.x, s.y = s.r * np.cos(s.a), s.r * np.sin(s.a); s.mx, s.my = np.maximum(s.r, 0.3) * alpha / b, np.full_like(s.r, (R - r0) / h)
        else: s.x, s.y = np.meshgrid((u - 0.5) * 2 * halb, (v - 0.5) * 2 * halb); s.r, s.a = np.hypot(s.x, s.y), np.arctan2(s.y, s.x); s.mx = s.my = np.full_like(s.r, 2 * halb / b); s.halb = halb
        s.H = np.zeros((h, b), F); s.C = np.zeros((h, b, 3), F); s.G = np.zeros((h, b, 3), F); s.fuge = np.zeros((h, b), F)
    def bildlage(s, feld, u, v):   # Graubild an den Stellen u, v (0..1, v nach oben) ablesen
        h, b = feld.shape; w = nd.map_coordinates(feld, [(1 - v) * h - 0.5, u * b - 0.5], order=1, mode='constant'); return np.where((u < 0) | (u > 1) | (v < 0) | (v > 1), 0, w).astype(F)
    def ringe(s, grenzen, stueck, saat=1, wackel=0.05, breite=None):
        """Steinringe: grenzen = Radien, stueck = ungefähre Steinlänge in Metern je Ring. Liefert Abstand zur Fuge (m) und Zufall je Stein"""
        w = (fbm(s.x * 1.1, s.y * 1.1, 3, saat) - 0.5) * wackel * 2; w2 = (fbm(s.x * 1.1 + 40, s.y * 1.1, 3, saat + 1) - 0.5) * wackel * 2; r = s.r + w; D = np.full(s.r.shape, 9, F); N = np.zeros(s.r.shape, F); rg = np.random.default_rng(saat); voll = s.alpha if s.art == 'polar' else tau
        for k, (a, e) in enumerate(zip(grenzen, grenzen[1:])):
            m = (r >= a) & (r < e); mitte = (a + e) / 2; L = stueck[k] if hasattr(stueck, '__len__') else stueck
            if s.art == 'polar':   # Fugen im Sektor; an den gespiegelten Rändern entweder eine Fuge oder die Mitte eines Steins
                n = max(1, voll * mitte / L); n = max(1, round(n * 2) / 2); st = voll / n; an = 0.0 if k % 2 else st / 2; f = [an + st * i + (0 if k % 2 and i == 0 else rg.uniform(-0.16, 0.16) * st) for i in range(int(n + 2)) if an + st * i < voll + st * 0.3]; f = [min(x, voll) if abs(x - voll) < st * 0.2 else x for x in f]; f = [x for x in f if -1e-6 <= x <= voll + 1e-6]
            else: n = max(3, round(tau * mitte / L)); st = tau / n; f = [-pi + st * (i + rg.uniform(-0.14, 0.14) + 0.5 * (k % 2)) for i in range(n)]
            f = np.array(sorted(f)); aw = s.a + w2 / np.maximum(s.r, 0.5); d = np.minimum(r - a, e - r); 
            for x in f:
                q = np.abs(aw - x); q = np.minimum(q, tau - q) if s.art != 'polar' else q; d = np.where(m, np.minimum(d, q * s.r), d)
            idx = np.searchsorted(f, aw); idx = idx % len(f) if s.art != 'polar' else idx; z = rg.random(len(f) + 2).astype(F); D = np.where(m, d, D); N = np.where(m, z[idx], N)
        return np.maximum(D, 0), N
    def relief(s, staerke=1.0):   # Höhe (m) -> Normalen in der Bildlage
        gy, gx = np.gradient(s.H); nx, ny = -gx / s.mx * staerke, gy / s.my * staerke; l = np.sqrt(nx * nx + ny * ny + 1); return np.stack([nx / l, ny / l, 1 / l], -1) * 0.5 + 0.5
    def schatten(s, weit=(0.05, 0.18), k=(6.5, 3)):   # dunkler, wo die Umgebung höher liegt
        t = np.ones_like(s.H)
        for m, q in zip(weit, k): sg = (m / float(np.median(s.my)), m / float(np.median(s.mx))); t *= 1 - np.clip((nd.gaussian_filter(s.H, sg, mode='nearest') - s.H) * q, 0, 0.6)
        return t

def pflaster(f, D, N, farben, saat=0, fuge=0.035, kuppe=0.05, hoch=0.045, ton=0.5, riss=0.35, moos=None, erde='4a4230', kante='e8e2c4'):
    """Steine aus Fugenabstand D und Zufall N: gerundete Kanten, Kippung, Sprünge, Abplatzer, Farbe je Stein; Moos wächst aus den Fugen"""
    x, y = f.x, f.y; g = fbm(x * 0.9, y * 0.9, 4, saat); m = fbm(x * 4, y * 4, 5, saat + 2); k = fbm(x * 23, y * 23, 4, saat + 4, 0.6); z1, z2, z3 = zellen(x * 0.75 + (m - 0.5) * 0.5, y * 0.75, saat + 1); sprung = (1 - ss(0.0, 0.022, z2)) * ss(1 - riss, 1.02 - riss, N * 0.6 + z3 * 0.55)
    platz = ss(0.62, 0.72, fbm(x * 3.1 + N * 9, y * 3.1, 4, saat + 5)) * (1 - ss(0.05, 0.22, D)); s = ss(fuge * 0.35, fuge + kuppe, D - platz * 0.05); H = hoch * s * (0.85 + 0.3 * N) + 0.012 * (m - 0.5) * s + 0.006 * (k - 0.5) - 0.02 * sprung * s
    t = np.clip(0.5 + (g - 0.5) * 0.9 + (N - 0.5) * ton + (m - 0.5) * 0.7 + (k - 0.5) * 0.25, 0, 1); P = [lin(c) for c in farben]; q = t * (len(P) - 1); i = np.clip(q.astype(int), 0, len(P) - 2); C = np.stack(P)[i] * (1 - (q - i))[..., None] + np.stack(P)[i + 1] * (q - i)[..., None]
    rand = s * (1 - ss(fuge + kuppe, fuge + kuppe + 0.07, D)); C = mix(C, lin(kante), rand * ss(0.42, 0.7, m) * 0.5); C = C * (1 - 0.55 * sprung * s)[..., None]; C = mix(lin(erde) * (0.7 + 0.6 * k)[..., None], C, s)
    if moos is not None:   # moos = Feld 0..1 (Menge), Farbpaar
        men, (md, mh) = moos; w = ss(0.52, 0.66, men * 0.75 + (1 - s) * 0.42 + (fbm(x * 1.6, y * 1.6, 5, saat + 6) - 0.5) * 0.95); fl = fbm(x * 40, y * 40, 3, saat + 7, 0.7); C = mix(C, mix(lin(md) * np.ones_like(C), lin(mh), ss(0.3, 0.7, fl * 0.7 + m * 0.3)), w); H = H * (1 - w * 0.35) + w * (0.022 + 0.022 * fl); f.moos = w
    return H, C
def fertig(f, licht=1.0):
    C = f.C * f.schatten()[..., None]; return np.clip(C * licht, 0, 1), f.relief(), np.clip(f.G, 0, 1)
def schreibe(name, sektor, mitte, extra=None):
    for i, art in enumerate(('farbe', 'relief', 'glut')):
        B = np.zeros((2048, 2048, 3), F); B[...] = (0.5, 0.5, 1) if art == 'relief' else 0; B[:, :1024] = sektor[i]; B[:1024, 1024:] = mitte[i]
        if extra: B[1024:, 1024:] = extra[i]
        Image.fromarray((np.clip(B, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{ZIEL}/{name}_{art}.png')
    print('Boden', name, flush=True)
def zeig(name, R, r0, n, b=1400):   # Draufsicht zusammensetzen (Prüfbild)
    im = np.asarray(Image.open(f'{ZIEL}/{name}_farbe.png'), F) / 255; gl = np.asarray(Image.open(f'{ZIEL}/{name}_glut.png'), F) / 255; no = np.asarray(Image.open(f'{ZIEL}/{name}_relief.png'), F) / 255 * 2 - 1; x, y = np.meshgrid(np.linspace(-R, R, b), np.linspace(R, -R, b)); r, a = np.hypot(x, y), np.arctan2(y, x) % tau; al = tau / n; k = np.floor(a / al); u = (a - k * al) / al; u = np.where(k % 2 == 1, 1 - u, u)
    px, py = np.clip(u * 1023, 0, 1023).astype(int), np.clip((1 - (r - r0) / (R - r0)) * 2047, 0, 2047).astype(int); m = r < r0; px = np.where(m, np.clip(1024 + (x / r0 * 0.5 + 0.5) * 1023, 1024, 2047), px).astype(int); py = np.where(m, np.clip((0.5 - y / r0 * 0.5) * 1023, 0, 1023), py).astype(int)
    B = im[py, px] * (0.55 + 0.6 * np.clip(no[py, px] @ np.array([0.45, 0.45, 0.77], F), 0, 1))[..., None] + gl[py, px] * 0.8; B[r > R] = 0.2; Image.fromarray((np.clip(B, 0, 1) * 255).astype(np.uint8)).save(f'{ZIEL}/{name}_oben.jpg', quality=88)

# ------------------------------------------------------------------ Arena 1: Ahnenhain
def arena1():
    R, r0, n = 18.7, 4.7, 12; al = tau / n; STEIN = ['5c6052', '7f8470', 'a0a388', 'bfbd9e']; MOOS = ('35501a', '8aa63a')
    def grund(f, D, N, s, extra=0.0): men = np.clip(0.18 + 0.75 * ss(9, 18.5, f.r) + extra, 0, 1); return pflaster(f, D, N, STEIN, s, 0.03, 0.055, 0.05, 0.75, 0.4, (men, MOOS))
    def runenband(f, a, e, anz, H, C, winkel, breit):   # helles Band mit glühenden Runen; winkel = Bogenmaß über den Sektor
        q = Z.Blatt(breit, 192); [Z.rune(q, (3 * i + 1) % 12, (i + 0.5) / anz, 0.5, 0.68, 11 / breit) for i in range(anz)]; g = f.bildlage(q.feld(1.4), winkel, (f.r - a) / (e - a)); m = ss(a, a + 0.04, f.r) * (1 - ss(e - 0.04, e, f.r)); return g * m, m
    # Sektor
    f = Feld('polar', 1024, 2048, R, r0, al); G = [4.7, 5.5, 6.6, 7.8, 9.1, 10.4, 11.0, 12.0, 12.5, 14.0, 15.6, 17.2, 19.0]; L = [0.9, 0.95, 1.25, 1.2, 1.5, 0.75, 9.9, 0.8, 1.7, 1.6, 2.0, 1.9]; D, N = f.ringe(G, L, 5, 0.05); H, C = grund(f, D, N, 3)
    a = f.a / al   # Flechtband 11–12: dunkle Einlage, erhabene Stränge
    q = Z.Blatt(1536, 256); Z.flechtband(q, 0.5, 0.62, 10, 0.026, x0=0, x1=1); fl = f.bildlage(q.feld(2.2), a, (f.r - 11.03) / 0.94); band = ss(11.0, 11.05, f.r) * (1 - ss(11.95, 12.0, f.r)); st = fbm(f.x * 9, f.y * 9, 4, 9); mo = f.moos; frei = band * (1 - mo * 0.8)
    C = mix(C, lin('4a4c3e') * (0.75 + 0.5 * st)[..., None], frei); C = mix(C, lin('d2cfa8') * (0.8 + 0.35 * st)[..., None], frei * fl); H = H * (1 - band) + band * (0.022 + 0.03 * ss(0.2, 0.9, fl) + 0.006 * st + mo * 0.012)
    # Runenring 4,7–5,5
    g, m = runenband(f, 4.72, 5.48, 4, H, C, a, 672); H = H * (1 - m) + m * (0.052 + 0.006 * st) - g * 0.03; C = mix(C, lin('8f947c') * (0.8 + 0.4 * st)[..., None], m); C = mix(C, lin('e8ffb0'), g * 0.8); f.G += g[..., None] * lin('8cff3c') * 0.95
    for rr in (4.74, 5.46, 10.98, 12.02): k = 1 - ss(0.018, 0.04, np.abs(f.r - rr)); H -= k * 0.025; C = C * (1 - 0.55 * k)[..., None]
    # Glühende Adern: vom Runenring laufen Kraftlinien nach außen zum Flechtband
    for wo, br in ((0.5, 0.05),): d = np.abs(a - wo) * al * f.r + 0.10 * (fbm(f.r[...] * 1.3, f.a * 0, 3, 4) - 0.5); k = (1 - ss(br * 0.5, br, d)) * ss(5.5, 5.7, f.r) * (1 - ss(10.8, 11.0, f.r)); H -= k * 0.03; C = mix(C, lin('d8ff9a'), k * 0.75); f.G += k[..., None] * lin('7cf034') * 0.8
    dunkel = 1 - 0.45 * ss(16.6, 18.6, f.r + (fbm(f.x, f.y, 3, 2) - 0.5) * 1.6); f.H, f.C = H, C * dunkel[..., None]; S = fertig(f)
    # Mitte: großes Dreifachwirbel-Zeichen in geschliffenem Stein
    f = Feld('flach', 1024, 1024, halb=4.7); D, N = f.ringe([0, 1.15, 2.1, 3.0, 3.9, 4.72], [9, 1.2, 1.25, 1.3, 1.35], 8, 0.04); H, C = grund(f, D, N, 11, -0.06); st = fbm(f.x * 9, f.y * 9, 4, 9)
    q = Z.Blatt(1024); Z.triskele(q, 0.5, 0.5, 0.40, 0.026); g = q.feld(1.2); innen = Z.Blatt(1024).kreis(0.5, 0.5, 0.425).feld(2); scheibe = innen; H = H * (1 - scheibe) + scheibe * (0.05 + 0.007 * (st - 0.5) + (H - 0.045) * 0.35); C = mix(C, mix(C, lin('9aa184') * (0.72 + 0.5 * st)[..., None], np.full_like(st, 0.55)), scheibe)
    H -= g * 0.035; C = mix(C, lin('e4ffa8'), g * 0.8); f.G += g[..., None] * lin('8cff3c')
    kr = Z.Blatt(1024).kreis(0.5, 0.5, 0.435, 0.012).kreis(0.5, 0.5, 0.478, 0.006).feld(1); H -= kr * 0.03; C = C * (1 - 0.5 * kr)[..., None]
    q = Z.Blatt(1024); [q.linie([(0.5 + math.cos(w) * d, 0.5 + math.sin(w) * d) for d in (0.446, 0.468)], 0.007) for w in (tau * i / 48 for i in range(48))]; k = q.feld(0.8); H -= k * 0.02; C = mix(C, lin('c8f080'), k * 0.4); f.G += k[..., None] * lin('7cf034') * 0.5
    f.H, f.C = H, C; schreibe('boden1', S, fertig(f)); zeig('boden1', R, r0, n)
# ------------------------------------------------------------------ Arena 2: Winterhof – Marmormosaik mit einer riesigen Schneeflocke aus Eis
def strecke(x, y, x0, y0, x1, y1): dx, dy = x1 - x0, y1 - y0; t = np.clip(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(x - x0 - t * dx, y - y0 - t * dy), t
def einlage(f, H, C, d, breite, stoff_, rand, glut=None, tief=0.0, r2=0.035):   # Einlegearbeit: d = Abstand (m, innen negativ); Metallrand außen herum
    m = 1 - ss(-0.012, 0.012, d); k = (1 - ss(r2 * 0.55, r2, np.abs(d))); H = H * (1 - m) + (0.045 + tief) * m; C = mix(C, stoff_, m); H = H * (1 - k) + 0.056 * k; C = mix(C, rand, k)
    if glut is not None: f.G += (m * (1 - k))[..., None] * glut
    return H, C
def arena2():
    R, r0, n = 22.6, 6.0, 12; al = tau / n; HELL = ['9fb2cc', 'c0cfe0', 'dde7f1', 'f2f7fc']; BLAU = ['1a3170', '274a9c', '3c66bc', '6a92d8']; GOLD = lin('e2b658'); SILBER = lin('dfeaf6')
    def marmor(f, D, N, farben, s, ton=0.55, riss=0.22): return pflaster(f, D, N, farben, s, 0.014, 0.03, 0.045, ton, riss, None, '4a5f8c', 'ffffff')
    def metall(f, c, s=0): q = fbm(f.x * 14, f.y * 14, 4, 5 + s); return c * (0.72 + 0.55 * q)[..., None]
    def eisfl(f, s=0):   # Eisfläche: tiefes Blau mit hellen Rissen
        g = fbm(f.x * 0.9 + 3, f.y * 0.9, 4, s); a, b, _ = zellen(f.x * 0.9 + (g - 0.5) * 2, f.y * 0.9, s + 2); a2, b2, _ = zellen(f.x * 2.6 + (g - 0.5) * 3, f.y * 2.6, s + 3); q = np.maximum(1 - ss(0.0, 0.05, b), (1 - ss(0.0, 0.07, b2)) * 0.5); C = mix(mix(lin('1d5aa6') * np.ones_like(f.C), lin('58b4e6'), ss(0.3, 0.7, g)), lin('f4fdff'), np.clip(q * 0.85 + ss(0.62, 0.8, fbm(f.x * 3, f.y * 3, 5, s + 1)) * 0.5, 0, 1)); return C, q
    f = Feld('polar', 1024, 2048, R, r0, al); a = f.a / al; x, y = f.r * np.cos(f.a), f.r * np.sin(f.a); a2 = al - f.a; x2, y2 = f.r * np.cos(a2), f.r * np.sin(a2)   # x/y längs der Achse a = 0, x2/y2 längs a = al
    G = [6.0, 7.3, 8.6, 10.0, 11.5, 13.1, 14.8, 16.6, 18.4, 19.1, 20.9, 23]; L = [1.05, 1.1, 1.3, 1.3, 1.5, 1.5, 1.7, 1.8, 0.95, 9.9, 1.6]; D, N = f.ringe(G, L, 4, 0.0); H, C = marmor(f, D, N, HELL, 2)
    # dunkle Rauten zwischen den Armen
    st = fbm(f.x * 8, f.y * 8, 4, 9); ek, eq = eisfl(f, 1); lap = mix(lin('12276a') * np.ones_like(C), lin('2f58b4'), ss(0.3, 0.75, fbm(f.x * 2.2, f.y * 2.2, 5, 4))) * (0.8 + 0.4 * st)[..., None]; ad = 1 - ss(0.0, 0.02, np.abs(fbm(f.x * 1.6, f.y * 1.6, 5, 6) - 0.5)); lap = mix(lap, GOLD, ad * 0.6)
    raute = np.maximum(np.abs(x2 - 12.6) / 3.6 + np.abs(y2) / 1.25 - 1, -9) * 1.0; H, C = einlage(f, H, C, raute, 0, lap, metall(f, GOLD), None); raute2 = np.abs(x2 - 12.6) / 2.3 + np.abs(y2) / 0.72 - 1; H, C = einlage(f, H, C, raute2 * 0.6, 0, ek, metall(f, SILBER), None)
    # Schneeflockenarm längs a = 0 (rundum sechs Arme), kleiner Arm längs a = al
    d = 9.0 * np.ones_like(f.r)
    def arm(d, x, y, r1, br, zw):
        e, t = strecke(x, np.abs(y), 6.2, 0, r1, 0); d = np.minimum(d, e - br * (1.15 - 0.45 * t)); q = np.abs(x - r1) + np.abs(y) * 1.5; d = np.minimum(d, (q - br * 3.2) * 0.7)
        for wo, l in zw: e, t = strecke(x, np.abs(y), wo, 0, wo + l * 0.5, l * 0.866); d = np.minimum(d, e - br * (0.85 - 0.4 * t)); q = np.abs(x - wo - l * 0.5) + np.abs(np.abs(y) - l * 0.866); d = np.minimum(d, (q - br * 1.7) * 0.7)
        return d
    d = arm(d, x, y, 17.3, 0.30, ((8.0, 1.5), (10.2, 2.3), (12.7, 2.7), (15.0, 1.7))); H, C = einlage(f, H, C, d, 0, ek, metall(f, SILBER), None, -0.004, 0.05); innen = ss(-0.05, -0.17, d); f.G += (innen * (0.30 + 0.7 * eq))[..., None] * lin('30b8ff') * 0.8
    d2 = arm(9.0 * np.ones_like(f.r), x2, y2, 8.9, 0.16, ((7.3, 0.7), (8.1, 0.5))); H, C = einlage(f, H, C, d2, 0, ek, metall(f, GOLD), None, 0, 0.035); f.G += (ss(-0.03, -0.10, d2) * (0.35 + 0.6 * eq))[..., None] * lin('30b8ff') * 0.7
    # Runenband 18,4–19,1 und Goldleisten
    band = ss(18.42, 18.46, f.r) * (1 - ss(19.04, 19.08, f.r)); q = Z.Blatt(2048, 128); [Z.rune(q, (5 * i + 2) % 12, (i + 0.5) / 9, 0.5, 0.62, 11 / 2048) for i in range(9)]; ru = f.bildlage(q.feld(1.3), a, (f.r - 18.42) / 0.66) * band; C = mix(C, lap, band); H = H * (1 - band) + band * 0.044 - ru * 0.02; C = mix(C, lin('e6fbff'), ru * 0.9); f.G += ru[..., None] * lin('48ccff') * 0.95
    for rr, br in ((18.38, 0.05), (19.12, 0.05), (20.9, 0.035), (6.05, 0.06), (7.3, 0.03)): k = 1 - ss(br * 0.6, br, np.abs(f.r - rr)); H = H * (1 - k) + 0.056 * k; C = mix(C, metall(f, GOLD, 2), k)
    # äußerer Ring: blaue Steine, Schnee von der Mauer her
    au = ss(20.93, 20.97, f.r); Hb, Cb = marmor(f, D, N, BLAU, 6); C = mix(C, Cb, au); raut = np.abs(((a * 12) % 1) - 0.5) * 2 * 0.42 + np.abs(f.r - 20.0) - 0.52; m = (f.r > 19.2) & (f.r < 20.85); H, C = einlage(f, H, C, np.where(m, raut, 9), 0, lap, metall(f, GOLD, 1), None, 0, 0.022)
    schnee = ss(0.45, 0.62, ss(19.6, 22.2, f.r) * 0.95 + (fbm(f.x * 0.55, f.y * 0.55, 5, 3) - 0.5) * 1.15); fl = fbm(f.x * 18, f.y * 18, 4, 5); C = mix(C, mix(lin('c2d4ec') * np.ones_like(C), lin('ffffff'), ss(0.3, 0.7, fl * 0.5 + fbm(f.x * 2, f.y * 2, 4, 2) * 0.5)), schnee); H = H * (1 - schnee * 0.7) + schnee * (0.05 + 0.05 * fbm(f.x * 2.2, f.y * 2.2, 4, 7) + 0.006 * fl); f.G *= (1 - schnee)[..., None]
    reif = ss(0.60, 0.78, fbm(f.x * 0.8 + 9, f.y * 0.8, 5, 8) + (1 - np.clip(H / 0.045, 0, 1)) * 0.18) * 0.55; C = mix(C, lin('eef6ff'), reif * (1 - schnee)); f.H, f.C = H, C * (1 - 0.35 * ss(21.4, 22.6, f.r))[..., None]; S = fertig(f)
    # Mitte: gefrorener Spiegel mit Goldring, zwölf Lapisfeldern und feiner Flocke; in der Mitte steht das Herz (r 1,9)
    f = Feld('flach', 1024, 1024, halb=r0); D, N = f.ringe([0, 2.1, 3.0, 5.2, 6.05], [9, 1.5, 9, 1.05], 8, 0.0); H, C = marmor(f, D, N, HELL, 3); st = fbm(f.x * 8, f.y * 8, 4, 9); ek, eq = eisfl(f, 5); lap = mix(lin('12276a') * np.ones_like(C), lin('2f58b4'), ss(0.3, 0.75, fbm(f.x * 2.2, f.y * 2.2, 5, 4))) * (0.8 + 0.4 * st)[..., None]; ad = 1 - ss(0.0, 0.02, np.abs(fbm(f.x * 1.6, f.y * 1.6, 5, 6) - 0.5)); lap = mix(lap, GOLD, ad * 0.6)
    m = (f.r > 3.0) & (f.r < 5.2); C = np.where(m[..., None], ek, C); H = np.where(m, 0.036 + 0.004 * eq, H); f.G += (m * (0.10 + 0.55 * eq))[..., None] * lin('2098e0') * 0.6
    q = Z.Blatt(1024); s6 = lambda w, d, o=0.0: (0.5 + (math.cos(w) * d - math.sin(w) * o) / 12, 0.5 + (math.sin(w) * d + math.cos(w) * o) / 12)
    for k in range(12):
        w = tau * k / 12; gr = k % 2 == 0; q.linie([s6(w, 2.2), s6(w, 5.0 if gr else 4.1)], 0.012 if gr else 0.008)
        for wo, l in (((3.1, 0.7), (3.8, 0.85), (4.4, 0.5)) if gr else ((3.3, 0.45),)): [q.linie([s6(w, wo), s6(w, wo + l * 0.5, e * l * 0.866)], 0.009 if gr else 0.006) for e in (-1, 1)]
        q.kreis(*s6(w, 5.0 if gr else 4.1), 0.011 if gr else 0.008)
    g = q.feld(0.9); H = H * (1 - g) + 0.054 * g; C = mix(C, lin('f4fcff'), g); f.G += g[..., None] * lin('48ccff') * 0.7
    for k in range(12): w = tau * (k + 0.5) / 12; u, v = f.x * math.cos(w) + f.y * math.sin(w), -f.x * math.sin(w) + f.y * math.cos(w); H, C = einlage(f, H, C, (np.abs(u - 5.62) / 0.36 + np.abs(v) / 0.62 - 1) * 0.3, 0, lap, metall(f, GOLD), None, 0, 0.022)
    k = f.r < 2.1; C = np.where(k[..., None], lap, C); H = np.where(k, 0.044, H)
    for rr, br in ((2.1, 0.05), (3.0, 0.05), (5.2, 0.06), (5.97, 0.05)): k = 1 - ss(br * 0.6, br, np.abs(f.r - rr)); H = H * (1 - k) + 0.058 * k; C = mix(C, metall(f, GOLD), k)
    f.H, f.C = H, C; schreibe('boden2', S, fertig(f)); zeig('boden2', R, r0, n)
# ------------------------------------------------------------------ Arena 3: Halle der Zwergenkönige – verschlungene Sterne aus Basalt und Messing, ringsum eine Gussrinne
def arena3():
    R, r0, n = 19.5, 5.6, 16; al = tau / n; GRA = ['39404b', '58626f', '7d8894', 'a2abb2']; BAS = ['12151b', '20252f', '333b48', '4c5665']; GOLD = lin('b9802f'); TUER = lin('3cf0d4')
    metall = lambda f, c, s=0: c * (0.62 + 0.75 * fbm(f.x * 14, f.y * 14, 4, 5 + s))[..., None]
    def stein(f, D, N, farben, s, ton=0.6, riss=0.35): return pflaster(f, D, N, farben, s, 0.022, 0.05, 0.045, ton, riss, None, '0c0d10', 'dfe6ea')
    basalt = lambda f, s=0: mix(lin('151921') * np.ones_like(f.C), lin('3a4350'), ss(0.25, 0.8, fbm(f.x * 2.4, f.y * 2.4, 5, 4 + s) * 0.7 + fbm(f.x * 13, f.y * 13, 3, s) * 0.3))
    f = Feld('polar', 1024, 2048, R, r0, al); a = f.a / al; x, y = f.r * np.cos(f.a), f.r * np.sin(f.a); a2 = al - f.a; x2, y2 = f.r * np.cos(a2), f.r * np.sin(a2)
    G = [5.6, 6.9, 8.3, 9.8, 11.4, 13.0, 14.7, 15.8, 16.1, 16.95, 18.3, 19.8]; L = [1.1, 1.3, 1.5, 1.7, 1.9, 2.1, 9.9, 9.9, 9.9, 1.9, 2.0]; D, N = f.ringe(G, L, 7, 0.0); H, C = stein(f, D, N, GRA, 2); st = fbm(f.x * 9, f.y * 9, 4, 9); bas = basalt(f)
    # Türkisfeld in den Rauten der Sterne
    ec, es = math.cos(al), math.sin(al); P = lambda r, w: (r * math.cos(w), r * math.sin(w)); patina = mix(lin('0e3a3a') * np.ones_like(C), lin('2a8078'), ss(0.3, 0.75, fbm(f.x * 2.6, f.y * 2.6, 5, 6))) * (0.8 + 0.4 * st)[..., None]
    for X, Y, r1, l, b in ((x, y, 12.15, 0.95, 0.42), (x2, y2, 12.15, 0.95, 0.42), (x, y, 7.05, 0.62, 0.36), (x2, y2, 7.05, 0.62, 0.36)):
        d = (np.abs(X - r1) / l + np.abs(Y) / b - 1) * 0.38; H, C = einlage(f, H, C, d, 0, patina, metall(f, GOLD), None, -0.004, 0.03); d = (np.abs(X - r1) / l + np.abs(Y) / b - 0.42) * 0.38; k = 1 - ss(-0.02, 0.02, d); C = mix(C, lin('74f0dc'), k * 0.9); f.G += k[..., None] * TUER * 0.8
    # zwei verschlungene Achtsterne: Spitzen auf r 14,1, innere Ecken auf r 5,9
    def band(H, C, d, br, glut):
        k = 1 - ss(br + 0.10, br + 0.16, d); H = H * (1 - k) + 0.012 * k; C = C * (1 - 0.72 * k)[..., None]   # Schattenfuge, damit das obere Band über dem unteren liegt
        m = 1 - ss(br - 0.012, br + 0.012, d); H = H * (1 - m) + (0.052 + 0.004 * st) * m; C = mix(C, bas, m); k = 1 - ss(0.022, 0.040, np.abs(d - br + 0.05)); H = H * (1 - k) + 0.062 * k; C = mix(C, metall(f, GOLD), k)
        k = 1 - ss(0.022, 0.040, d); H -= k * 0.02; C = mix(C, lin('74f0dc') if glut else metall(f, GOLD, 1), k); f.G = f.G * (1 - m)[..., None] + ((k[..., None] * TUER * 0.95) if glut else 0); return H, C
    (px, py), (qx, qy) = P(14.1, 0), P(6.05, al); d1 = strecke(x, y, px, py, qx, qy)[0]; d2 = strecke(x2, y2, px, py, qx, qy)[0]; kreuz = np.hypot(f.r - 8.75, (a - 0.5) * al * f.r)
    H, C = band(H, C, d2, 0.27, False); H, C = band(H, C, d1, 0.27, True)
    # Gussrinne: flüssiges Metall unter einem Messingrost, an den Achsen Brücken aus Basalt
    m = ss(14.72, 14.76, f.r) * (1 - ss(15.78, 15.82, f.r)); g = fbm(f.x * 1.6, f.y * 1.6, 5, 12); z1, z2, z3 = zellen(f.x * 2.2 + (g - 0.5) * 2, f.y * 2.2, 13); kr = ss(0.05, 0.42, z2 + (g - 0.5) * 0.7); heiss = np.clip(1 - kr * 0.72 + (g - 0.5) * 0.5, 0, 1); C = mix(C, mix(mix(lin('3a1206') * np.ones_like(C), lin('ff6a14'), heiss), lin('ffd070'), ss(0.82, 1.0, heiss) * 0.75), m); H = H * (1 - m) + m * (-0.05 + 0.012 * kr); f.G = f.G * (1 - m)[..., None] + (m * (0.18 + 0.82 * heiss))[..., None] * mix(lin('ff4a08') * np.ones_like(C), lin('ffb840'), heiss) * 1.0
    nb = 13; q = np.abs(((a * nb) % 1) - 0.5) * al * f.r / nb; rost = np.maximum(1 - ss(0.035, 0.055, q), 1 - ss(0.03, 0.05, np.abs(f.r - 15.27))) * m; H = H * (1 - rost) + 0.05 * rost; C = mix(C, metall(f, lin('9a6424'), 3), rost); f.G *= (1 - rost)[..., None]
    for X, Y in ((x, y), (x2, y2)): d = np.maximum(np.abs(Y) - 0.62, np.abs(f.r - 15.27) - 0.60); mm = 1 - ss(-0.012, 0.012, d); f.G *= (1 - mm)[..., None]; H, C = einlage(f, H, C, d, 0, bas, metall(f, GOLD, 2), None, 0.006, 0.04)
    q = Z.Blatt(256); Z.rune(q, 4, 0.5, 0.5, 0.74, 0.085); ru = f.bildlage(q.feld(1), 0.5 + y / 1.1, 0.5 + (f.r - 15.27) / 1.1); q = Z.Blatt(256); Z.rune(q, 8, 0.5, 0.5, 0.74, 0.085); ru = np.maximum(ru, f.bildlage(q.feld(1), 0.5 + y2 / 1.1, 0.5 + (f.r - 15.27) / 1.1)); H -= ru * 0.02; C = mix(C, lin('74f0dc'), ru * 0.9); f.G += ru[..., None] * TUER * 0.9
    for rr in (14.68, 15.86): k = 1 - ss(0.055, 0.08, np.abs(f.r - rr)); H = H * (1 - k) + 0.060 * k; C = mix(C, metall(f, GOLD, 2), k); f.G *= (1 - k)[..., None]
    # Mäander aus Messing 16,1–16,95
    m = ss(16.10, 16.13, f.r) * (1 - ss(16.92, 16.95, f.r)); H = H * (1 - m) + m * (0.044 + 0.004 * st); C = mix(C, bas, m); q = Z.Blatt(1536, 192); w = 6
    for i in range(w): u = i / w; q.linie([(u, 0.84), (u + 0.045, 0.84), (u + 0.045, 0.18), (u + 0.128, 0.18), (u + 0.128, 0.60), (u + 0.088, 0.60), (u + 0.088, 0.42)], 0.0075); q.linie([(u + 0.045, 0.84), (u + 1 / w, 0.84)], 0.0075)
    k = f.bildlage(q.feld(1), a, (f.r - 16.12) / 0.82) * m; H += k * 0.012; C = mix(C, metall(f, GOLD, 4), k); k = 1 - ss(0.03, 0.05, np.abs(f.r - 16.97)); H = H * (1 - k) + 0.058 * k; C = mix(C, metall(f, GOLD, 5), k)
    au = ss(16.98, 17.02, f.r); Hb, Cb = stein(f, D, N, BAS, 6); C = mix(C, Cb, au); staub = ss(0.5, 0.75, fbm(f.x * 0.7, f.y * 0.7, 5, 3) + 0.35 * ss(16.5, 19.2, f.r) - 0.12) * 0.45; C = mix(C, lin('6a5a48') * (0.7 + 0.6 * st)[..., None], staub * (1 - np.clip(f.G.max(-1) * 3, 0, 1)))
    k = 1 - ss(0.045, 0.065, np.abs(f.r - 5.68)); H = H * (1 - k) + 0.060 * k; C = mix(C, metall(f, GOLD, 6), k); f.G *= (1 - k)[..., None]; f.H, f.C = H, C * (1 - 0.45 * ss(18.0, 19.4, f.r))[..., None]; S = fertig(f)
    # Mitte: Achteck mit gekreuzten Hämmern und Krone, Runenring
    f = Feld('flach', 1024, 1024, halb=r0); D, N = f.ringe([0, 3.5, 4.35, 4.42, 5.6], [9, 9, 9, 1.4], 8, 0.0); H, C = stein(f, D, N, GRA, 3); st = fbm(f.x * 9, f.y * 9, 4, 9); bas = basalt(f, 3); patina = mix(lin('0e3a3a') * np.ones_like(C), lin('2a8078'), ss(0.3, 0.75, fbm(f.x * 2.6, f.y * 2.6, 5, 6))) * (0.8 + 0.4 * st)[..., None]
    w = (f.a % (tau / 16)) - tau / 32; achteck = f.r * np.cos(((f.a + pi / 8) % (pi / 4)) - pi / 8); m = f.r < 4.38; H = np.where(m, 0.046 + 0.004 * st, H); C = np.where(m[..., None], bas, C)
    q = Z.Blatt(2048, 128); [Z.rune(q, (5 * i + 2) % 12, (i + 0.5) / 24, 0.5, 0.60, 7 / 2048) for i in range(24)]; k = f.bildlage(q.feld(0.9), 1 - ((f.a / tau - 0.25) % 1), (f.r - 3.62) / 0.70); H -= k * 0.02; C = mix(C, lin('74f0dc'), k * 0.9); f.G += k[..., None] * TUER * 0.9
    H, C = einlage(f, H, C, achteck - 3.36, 0, patina, metall(f, GOLD), None, 0, 0.055); H, C = einlage(f, H, C, achteck - 3.05, 0, bas, metall(f, GOLD, 1), None, 0.004, 0.03)
    q = Z.Blatt(1024); s2 = 0.5 / r0; hm = lambda g, w_, y0: [(0.5 + s2 * g * (u * math.cos(w_) - v * math.sin(w_)), 0.5 + s2 * (y0 + g * (u * math.sin(w_) + v * math.cos(w_)))) for u, v in HAMMER]
    HAMMER = [(-0.5, -0.80), (0.5, -0.80), (0.58, -0.66), (0.58, -0.36), (0.5, -0.22), (0.09, -0.22), (0.09, 0.86), (0.16, 0.90), (0.16, 1.02), (-0.16, 1.02), (-0.16, 0.90), (-0.09, 0.86), (-0.09, -0.22), (-0.5, -0.22), (-0.58, -0.36), (-0.58, -0.66)]
    lagen = []
    for w_ in (-0.68, 0.68): q = Z.Blatt(1024); q.flaeche(hm(2.0, w_, 0.28)); q2 = Z.Blatt(1024); q2.flaeche(hm(2.0, w_, 0.28)); q2.linie(hm(2.0, w_, 0.28), 0.016, zu=True); lagen.append((q.feld(0.8), q2.feld(1.6)))
    for g_, rand in lagen: k = np.clip(rand - g_, 0, 1); H = H * (1 - k) + 0.02 * k; C = C * (1 - 0.8 * k)[..., None]; H = H * (1 - g_) + 0.060 * g_; C = mix(C, metall(f, GOLD, 7) * 0.75, g_)
    q = Z.Blatt(1024); [q.linie([hm(2.0, w_, 0.28)[0] and (0.5 + s2 * 2.0 * (u * math.cos(w_) - v * math.sin(w_)), 0.5 + s2 * (0.28 + 2.0 * (u * math.sin(w_) + v * math.cos(w_)))) for u, v in l], 0.007) for w_ in (-0.68, 0.68) for l in ([(-0.30, -0.70), (-0.30, -0.32)], [(0.30, -0.70), (0.30, -0.32)], [(-0.18, -0.51), (0.18, -0.51)])]; k = q.feld(0.8); H -= k * 0.02; C = mix(C, lin('74f0dc'), k); f.G += k[..., None] * TUER
    q = Z.Blatt(1024); kr = [(-0.72, -1.55), (-0.72, -2.25), (-0.38, -1.92), (0, -2.55), (0.38, -1.92), (0.72, -2.25), (0.72, -1.55)]; q.flaeche([(0.5 + s2 * u, 0.5 + s2 * v) for u, v in kr]); k = q.feld(0.9); H = H * (1 - k) + 0.058 * k; C = mix(C, metall(f, GOLD, 8) * 0.75, k); [None for _ in ()]
    q = Z.Blatt(1024); [q.kreis(0.5 + s2 * u, 0.5 + s2 * v, 0.010) for u, v in ((-0.4, -1.72), (0, -1.76), (0.4, -1.72), (0, 2.35), (-1.9, 0.9), (1.9, 0.9))]; k = q.feld(0.8); C = mix(C, lin('74f0dc'), k); f.G += k[..., None] * TUER
    for rr, br in ((3.52, 0.045), (4.40, 0.06), (5.52, 0.05)): k = 1 - ss(br * 0.6, br, np.abs(f.r - rr)); H = H * (1 - k) + 0.060 * k; C = mix(C, metall(f, GOLD, 9), k)
    f.H, f.C = H, C; schreibe('boden3', S, fertig(f)); zeig('boden3', R, r0, n)
def arena4():   # Sonnentempel: Sternenring, Sonnenstrahlen, Hieroglyphenkreis, Lotusring; Mitte = Skarabäus auf der Sonnenscheibe (bricht nach dem Sieg ein)
    import hiero as H
    R, r0, n = 27.2, 4.75, 16; al = tau / n; KAL = ['b39a72', 'cdb68c', 'e2d0a8', 'f0e4c4']; SAN = ['8c6438', 'ad8248', 'c89c60', 'dcb87c']; GOLD = lin('c8902c'); TUER = lin('38f0d8'); LAPIS = lin('1a3694'); KARN = lin('b4381a'); TK = lin('1a9a92'); NACHT = lin('0c1c5c')
    metall = lambda f, c, s=0: c * (0.62 + 0.75 * fbm(f.x * 14, f.y * 14, 4, 5 + s))[..., None]
    def stein(f, D, N, farben, s, ton=0.5, riss=0.25): return pflaster(f, D, N, farben, s, 0.018, 0.04, 0.04, ton, riss, None, '5a3c1c', 'fff4d6')
    def halbedel(f, c, s=0, ader='d8a848'): q = fbm(f.x * 2.2, f.y * 2.2, 5, 6 + s); k = 1 - ss(0.006, 0.03, np.abs(fbm(f.x * 1.3, f.y * 1.3, 5, 11 + s) - 0.5)); return mix(mix(c * 0.62 * np.ones_like(f.C), c * 1.35, ss(0.28, 0.75, q)), lin(ader), k * 0.75 * ss(0.4, 0.6, fbm(f.x * 0.9, f.y * 0.9, 3, 2 + s)))
    granit = lambda f, s=0: mix(lin('12141b') * np.ones_like(f.C), lin('353c4c'), ss(0.3, 0.8, fbm(f.x * 3.0, f.y * 3.0, 5, 4 + s) * 0.6 + fbm(f.x * 24, f.y * 24, 3, s) * 0.4))
    farblage = lambda f, bild, u, v: np.stack([f.bildlage(bild[..., i], u, v) for i in range(3)], -1)
    def leiste(f, H_, C, rr, br, s=0): k = 1 - ss(br * 0.7, br, np.abs(f.r - rr)); f.G *= (1 - k)[..., None]; return H_ * (1 - k) + 0.056 * k, mix(C, metall(f, GOLD, s), k)
    stern5 = lambda x, y, g, asp: [(x + g * (1 if k % 2 == 0 else 0.42) * math.cos(k * pi / 5 - pi / 2), y + asp * g * (1 if k % 2 == 0 else 0.42) * math.sin(k * pi / 5 - pi / 2)) for k in range(10)]
    def sandwehe(f, H_, C, k): q = fbm(f.x * 0.55, f.y * 0.55, 5, 23); w = 0.5 + 0.5 * np.sin(f.r * 21 + 5 * fbm(f.x * 1.2, f.y * 1.2, 4, 31) * 4); m = ss(0.0, 0.16, k + (q - 0.5) * 1.1); f.G *= (1 - m * 0.92)[..., None]; korn = 0.86 + 0.28 * fbm(f.x * 40, f.y * 40, 2, 3); return H_ * (1 - m) + m * (0.052 + 0.010 * w), mix(C, mix(lin('c49450') * np.ones_like(C), lin('e8c484'), w * 0.6 + 0.4 * q) * korn[..., None], m * 0.94)
    f = Feld('polar', 1024, 2048, R, r0, al); a = f.a / al; b_ = np.minimum(f.a, al - f.a); x2, y2 = f.r * np.cos(b_), f.r * np.sin(b_); x, y = f.r * np.cos(f.a - al / 2), f.r * np.sin(f.a - al / 2)
    G = [4.75, 7.25, 8.9, 10.6, 12.4, 13.95, 15.25, 16.9, 18.7, 20.35, 21.55, 23.3, 25.2, 27.4]; L = [9.9, 1.45, 1.6, 1.8, 2.0, 9.9, 2.0, 2.1, 2.2, 9.9, 2.1, 2.2, 2.3]; D, N = f.ringe(G, L, 11, 0.0); H_, C = stein(f, D, N, KAL, 2); Hs, Cs = stein(f, D, N, SAN, 5); C = mix(C, Cs, np.maximum(ss(21.5, 21.6, f.r), (np.abs(f.r - 11.5) < 0.9) * 0.55)); st = fbm(f.x * 9, f.y * 9, 4, 9)
    lap, kar, tue, gra = halbedel(f, LAPIS), halbedel(f, KARN, 3), halbedel(f, TK, 5, 'c8f4e4'), granit(f)
    # Sternenring 5,0–6,85 und Farbband
    m = 1 - ss(6.86, 6.89, f.r); H_ = H_ * (1 - m) + m * (0.044 + 0.003 * st); C = mix(C, halbedel(f, NACHT * 1.15, 8), m); q = Z.Blatt(1024, 780); [q.flaeche(stern5((i + 0.5 * (j % 2)) / 5, (j + 0.5) / 4, 0.048 if j % 2 else 0.036, 1024 / 780)) for j in range(4) for i in range(6 - j % 2)]; k = f.bildlage(q.feld(0.8), a, (f.r - 5.02) / 1.80) * m; H_ += k * 0.012; C = mix(C, metall(f, lin('ffd070'), 2), k); f.G += k[..., None] * lin('ff b8 40'.replace(' ', '')) * 0.40
    m = ss(6.86, 6.89, f.r) * (1 - ss(7.27, 7.30, f.r)); c = H.Bunt(1536, 128); H.farbband(c, 0, 1536, 0, 128, 24); C = mix(C, farblage(f, c.feld(0.10, 3), a, (f.r - 6.88) / 0.40), m); H_ = H_ * (1 - m) + 0.044 * m
    for rr, br in ((4.90, 0.13), (6.87, 0.045), (7.29, 0.05)): H_, C = leiste(f, H_, C, rr, br, 1)
    # Sonnenstrahlen: lang in der Sektormitte (Lapis, Karneolkern, Leuchtlinie), kurz auf der Grenze (Türkis)
    def strahl(X, Y, rs, re, w0): w = w0 * (1 - (X - rs) / (re - rs)); return np.maximum((np.abs(Y) - w) * math.cos(math.atan2(w0, re - rs)), rs - X)
    d = strahl(x2, y2, 7.42, 11.35, 0.52); H_, C = einlage(f, H_, C, d, 0, tue, metall(f, GOLD, 3), None, 0.002, 0.040); d = strahl(x, y, 7.42, 13.65, 1.02); H_, C = einlage(f, H_, C, d, 0, lap, metall(f, GOLD, 4), None, 0.002, 0.045); d = strahl(x, y, 7.75, 12.05, 0.60); H_, C = einlage(f, H_, C, d, 0, kar, metall(f, GOLD, 5), None, 0.004, 0.030); k = 1 - ss(0.022, 0.040, np.abs(d - 0.115)); k *= (x > 7.6); H_ -= k * 0.018; C = mix(C, lin('90fff0'), k * 0.95); f.G += k[..., None] * TUER * 0.95
    for r1, g_ in ((13.05, 0.30),): d = np.hypot(x2 - r1, y2) - g_; H_, C = einlage(f, H_, C, d, 0, kar, metall(f, GOLD, 6), None, 0.004, 0.045); d = np.hypot(x2 - r1, y2) - 0.12; H_, C = einlage(f, H_, C, d, 0, metall(f, GOLD, 6), metall(f, GOLD), None, 0.008, 0.02)
    # Hieroglyphenkreis 13,95–15,25
    m = ss(13.93, 13.96, f.r) * (1 - ss(15.24, 15.27, f.r)); H_ = H_ * (1 - m) + m * (0.046 + 0.003 * st); C = mix(C, gra, m); f.G *= (1 - m)[..., None]; q = Z.Blatt(2560, 580); [H.glyphe(q, g_, (i + 0.5) / 6, 0.5, 0.066) for i, g_ in enumerate((4, 10, 0, 6, 1, 12))]; k = f.bildlage(q.feld(0.9), a, (f.r - 13.95) / 1.30) * m; H_ -= k * 0.022; C = mix(C, lin('90fff0'), k * 0.95); f.G += k[..., None] * TUER * 0.95
    for rr, br in ((13.90, 0.07), (15.30, 0.07)): H_, C = leiste(f, H_, C, rr, br, 2)
    # Lotus in der Sektormitte 15,9–19,9
    for w0, l, b, stoff_, t_ in ((-1.12, 1.55, 0.30, lap, 1), (1.12, 1.55, 0.30, lap, 2), (-0.72, 1.95, 0.36, tue, 3), (0.72, 1.95, 0.36, tue, 4), (-0.34, 2.25, 0.36, lap, 1), (0.34, 2.25, 0.36, lap, 2), (0.0, 2.55, 0.40, kar, 5)):
        X, Y = (x - 16.45) * math.cos(w0) + y * math.sin(w0), -(x - 16.45) * math.sin(w0) + y * math.cos(w0); t = np.clip(X / l, 0, 1); d = np.where((X > 0) & (X < l), (np.abs(Y) - b * np.maximum(np.sin(pi * t ** 0.72), 0) ** 0.9) * 0.9, np.hypot(X - np.clip(X, 0, l), Y)); H_, C = einlage(f, H_, C, d, 0, stoff_, metall(f, GOLD, 6 + t_), None, 0.003 + 0.0015 * t_, 0.036)
    d = np.maximum(np.hypot(x - 16.42, y) - 0.46, 16.30 - x); H_, C = einlage(f, H_, C, d, 0, metall(f, GOLD, 9), metall(f, GOLD, 9), None, 0.012, 0.03); d = np.maximum(np.abs(y) - 0.09, np.abs(x - 15.85) - 0.45); H_, C = einlage(f, H_, C, d, 0, tue, metall(f, GOLD), None, 0.004, 0.03)
    # Lotusfries 20,35–21,55
    m = ss(20.36, 20.39, f.r) * (1 - ss(21.51, 21.54, f.r)); c = H.Bunt(2048, 288); H.lotusfries(c, 0, 2048, 36, 252, 14); H.farbband(c, 0, 2048, 0, 36, 48); H.farbband(c, 0, 2048, 252, 288, 48); C = mix(C, farblage(f, c.feld(0.12, 7), a, (f.r - 20.37) / 1.15), m); H_ = H_ * (1 - m) + (0.044 + 0.003 * st) * m
    for rr, br in ((20.34, 0.065), (21.56, 0.065)): H_, C = leiste(f, H_, C, rr, br, 4)
    H_, C = sandwehe(f, H_, C, -0.34 + 0.52 * ss(20.0, 26.0, f.r) - 0.10 * (f.r < 15.5)); staub = ss(0.45, 0.8, fbm(f.x * 0.8, f.y * 0.8, 5, 13)) * 0.30 * (1 - np.clip(f.G.max(-1) * 3, 0, 1)); C = mix(C, lin('d0a058'), staub); f.H, f.C = H_, C; S = fertig(f)
    # Mitte
    f = Feld('flach', 1024, 1024, halb=r0); D, N = f.ringe([0, 2.62, 3.72, 4.75], [9, 0.9, 1.2], 8, 0.0); H_, C = stein(f, D, N, KAL, 3); st = fbm(f.x * 9, f.y * 9, 4, 9); m = f.r < 2.6; H_ = np.where(m, 0.044 + 0.003 * st, H_); C = np.where(m[..., None], halbedel(f, LAPIS, 2), C)
    for i, (rs, re, w0, c_) in enumerate(((2.66, 3.62, 0.24, TK), (2.66, 3.62, 0.30, KARN))): w = ((f.a / (tau / 16) + 0.5 * i) % 1 - 0.5) * tau / 16; d = strahl(f.r * np.cos(w), f.r * np.sin(w), rs, re, w0); H_, C = einlage(f, H_, C, d, 0, halbedel(f, c_, i), metall(f, GOLD, i), None, 0.003, 0.026)
    m = ss(3.74, 3.76, f.r) * (1 - ss(4.52, 4.55, f.r)); H_ = H_ * (1 - m) + 0.046 * m; C = mix(C, granit(f, 3), m); q = Z.Blatt(4096, 124); [H.glyphe(q, (5 * i + 4) % 14, (i + 0.5) / 32, 0.5, 0.0118) for i in range(32)]; k = f.bildlage(q.feld(0.7), 1 - ((f.a / tau - 0.25) % 1), (f.r - 3.76) / 0.78) * m; H_ -= k * 0.02; C = mix(C, lin('90fff0'), k * 0.95); f.G += k[..., None] * TUER * 0.95
    s2 = 0.5 / r0; q = Z.Blatt(1024)   # Schwingen und Skarabäus, liegend in Gold mit Halbedelsteinen
    for i in range(16): q.flaeche(stern5(0.5 + s2 * 2.28 * math.cos(tau * i / 16), 0.5 + s2 * 2.28 * math.sin(tau * i / 16), 0.0115, 1))
    k = q.feld(0.6); C = mix(C, metall(f, lin('ffd070'), 3), k); H_ += k * 0.010; q = Z.Blatt(1024); H.glyphe(q, 4, 0.5, 0.52, 0.205); g_ = q.feld(0.8); q2 = Z.Blatt(1024); H.glyphe(q2, 4, 0.5, 0.52, 0.205, 0.012); r_ = np.clip(q2.feld(1.4) - g_, 0, 1); H_ = H_ * (1 - g_) + 0.066 * g_; C = mix(C, NACHT * 0.4, r_ * 0.8); C = mix(C, metall(f, GOLD, 6) * 1.1, g_); q = Z.Blatt(1024); q.kreis(0.5, 0.5 - s2 * 1.62, s2 * 0.42); k = q.feld(0.7); H_ = H_ * (1 - k) + 0.062 * k; C = mix(C, lin('ff c0 50'.replace(' ', '')), k); f.G += k[..., None] * lin('ffa030') * 0.9
    for rr, br in ((2.62, 0.055), (3.73, 0.045), (4.60, 0.10)): H_, C = leiste(f, H_, C, rr, br, 5)
    ri = 1 - ss(0.004, 0.018, np.abs(fbm(f.x * 0.75, f.y * 0.75, 5, 41) - 0.5)); H_ -= ri * 0.02; C *= (1 - 0.55 * ri)[..., None]; f.H, f.C = H_, C; schreibe('boden4', S, fertig(f)); zeig('boden4', R, r0, n)
def arena5():   # Drachenkrone: Flammenkranz, Drachenschuppen, Runenring, acht Flammenblätter (sechs davon um ein Lavabecken), Kettenband, zum Rand hin glühende Fugen
    R, r0, n = 30.3, 6.5, 16; al = tau / n; BAS = ['17151b', '26232c', '37333f', '4c4654']; ASCHE = ['2a2426', '3c3435', '524846', '6a5c56']; GOLD = lin('b87c2a'); GLUT = lin('ff6a18'); HEISS = lin('ffc060'); GRAN = lin('7c1018')
    metall = lambda f, c, s=0: c * (0.58 + 0.80 * fbm(f.x * 14, f.y * 14, 4, 5 + s))[..., None]
    def stein(f, D, N, farben, s, ton=0.55, riss=0.45): return pflaster(f, D, N, farben, s, 0.022, 0.05, 0.048, ton, riss, None, '0a0708', 'b8a8b4')
    obsi = lambda f, s=0: mix(lin('0d0b12') * np.ones_like(f.C), lin('352c44'), ss(0.35, 0.85, fbm(f.x * 1.6 + 2 * fbm(f.x * 0.7, f.y * 0.7, 3, 2 + s), f.y * 1.6, 5, 4 + s))) * (0.85 + 0.3 * fbm(f.x * 20, f.y * 20, 3, s))[..., None]
    granat = lambda f, s=0: mix(GRAN * 0.45 * np.ones_like(f.C), GRAN * 1.5, ss(0.28, 0.78, fbm(f.x * 2.4, f.y * 2.4, 5, 6 + s)))
    def leiste(f, H_, C, rr, br, s=0): k = 1 - ss(br * 0.7, br, np.abs(f.r - rr)); f.G *= (1 - k)[..., None]; return H_ * (1 - k) + 0.060 * k, mix(C, metall(f, GOLD, s), k)
    def glut(f, C, k, st=1.0, tief=0.020):   # Glutlinie: außen rot, innen fast weiß
        k = np.clip(k, 0, 1); f.G = np.maximum(f.G, k[..., None] * mix(GLUT * np.ones_like(C), HEISS, ss(0.55, 1.0, k)) * st); return mix(C, lin('ffb060'), k * 0.85), k * tief
    def flamme(X, Y, r1, r2, w0): t = np.clip((X - r1) / (r2 - r1), 0, 1); w = w0 * np.maximum(np.sin(pi * t ** 0.62), 0) ** 0.85 * (1 - 0.35 * t); return np.where((X > r1) & (X < r2), (np.abs(Y) - w) * 0.80, np.hypot(X - np.clip(X, r1, r2), Y))
    f = Feld('polar', 1024, 2048, R, r0, al); a = f.a / al; b_ = np.minimum(f.a, al - f.a); xm, ym = f.r * np.cos(f.a - al / 2), f.r * np.sin(f.a - al / 2); x, y = f.r * np.cos(f.a), f.r * np.sin(f.a); a2 = al - f.a; x2, y2 = f.r * np.cos(a2), f.r * np.sin(a2); st = fbm(f.x * 9, f.y * 9, 4, 9)
    G = [6.5, 7.1, 9.35, 13.9, 15.75, 17.6, 19.6, 21.7, 23.6, 25.2, 26.7, 28.4, 30.6]; L = [9.9, 9.9, 9.9, 9.9, 2.1, 2.3, 2.4, 2.5, 2.6, 9.9, 2.3, 2.7]; D, N = f.ringe(G, L, 21, 0.05); H_, C = stein(f, D, N, BAS, 2); Ha, Ca = stein(f, D, N, ASCHE, 6); C = mix(C, Ca, ss(26.6, 26.8, f.r) * 0.75 + (np.abs(f.r - 20.6) < 1.05) * 0.30); ob = obsi(f)
    # Lavaadern: gewundene Risse, zum Rand hin mehr; dazu Glut in den Fugen des äußeren Rings
    q = fbm(f.x * 0.42 + 0.6 * fbm(f.x * 1.3, f.y * 1.3, 4, 3), f.y * 0.42, 5, 17); ad = np.abs(q - 0.5) / 0.42; wo = ss(0.42, 0.62, fbm(f.x * 0.28, f.y * 0.28, 3, 29) + 0.22 * ss(15, 29, f.r) - 0.05); k = (1 - ss(0.004, 0.017 + 0.014 * wo, ad)) * wo * ss(15.6, 16.6, f.r); C *= (1 - 0.6 * (1 - ss(0.03, 0.16, ad)) * wo * ss(15.6, 16.6, f.r))[..., None]; C, t = glut(f, C, k, 0.95); H_ -= t * 1.6
    k = (1 - ss(0.006, 0.026, D)) * ss(26.6, 27.4, f.r) * ss(0.40, 0.66, fbm(f.x * 0.45, f.y * 0.45, 3, 8) + 0.20 * ss(27, 30, f.r)); C, t = glut(f, C, k, 0.90); H_ -= t
    # Flammenkranz 7,1–9,3 (16 Zungen, dazwischen kleine)
    m = ss(6.5, 6.55, f.r) * (1 - ss(9.32, 9.36, f.r)); H_ = H_ * (1 - m) + (0.044 + 0.004 * st) * m; C = mix(C, ob, m); f.G *= (1 - m)[..., None]
    for X, Y, r1, r2, w, sf in ((x2, y2, 7.10, 8.55, 0.36, 1), (x, y, 7.10, 8.55, 0.36, 2), (xm, ym, 7.08, 9.22, 0.62, 3)): d = flamme(X, Y, r1, r2, w); H_, C = einlage(f, H_, C, d, 0, granat(f, sf), metall(f, GOLD, sf), None, 0.004, 0.040); C, t = glut(f, C, 1 - ss(-0.02, 0.06, flamme(X, Y, r1 + 0.18, r1 + (r2 - r1) * 0.66, w * 0.34) + 0.02), 0.9); H_ -= t
    # Drachenschuppen 9,35–13,9: Reihen wie Dachziegel, Spitzen nach außen; unter manchen glimmt es
    m0 = ss(9.36, 9.40, f.r) * (1 - ss(13.86, 13.90, f.r)); hs, cs, gs = np.zeros_like(H_), ob * 0.35, np.zeros_like(H_); hz = fbm(f.x * 0.55, f.y * 0.55, 4, 12); z_ = 5
    for j in range(8, -2, -1):
        rj = 9.36 + 0.56 * j; off = 0.5 * (j % 2); q = a * z_ + off; u = (q % 1) - 0.5; wi = al * f.r / z_; v = (f.r - rj) / 1.12; zahl = _T[4][(np.minimum(np.floor(q), 2 * z_ - np.floor(q)).astype(int) * 7 + j * 31) % 256, 11]
        b = 0.5 * np.sqrt(np.clip(1 - np.clip((v - 0.42) / 0.58, 0, 1) ** 2.2, 0, 1)); d = np.where(v < 1, (np.abs(u) - b) * wi, 9.0); d = np.maximum(d, (v - 1) * 1.12); k = (1 - ss(-0.014, 0.006, d)) * (v > -0.05); sch = 1 - ss(0.0, 0.11, d); drin = (v > -0.05) & (v < 1.15)
        cs = cs * (1 - 0.75 * sch * drin * (1 - k))[..., None]; hs = np.where(drin, hs * (1 - sch * 0.5 * (1 - k)), hs); gs = gs * (1 - k)
        gl = (zahl > 0.70) * ss(0.42, 0.6, hz); gs = np.maximum(gs, (1 - ss(0.0, 0.07, np.abs(d - 0.02))) * (1 - k) * drin * gl * (v > 0.35)); hh = 0.022 + 0.034 * np.clip(v, 0, 1) - 0.030 * (np.abs(u) * 2) ** 2.4; c_ = ob * (0.75 + 0.9 * zahl + 0.55 * np.clip(v, 0, 1))[..., None]; c_ = mix(c_, lin('6a5478') * np.ones_like(C), (1 - ss(0.0, 0.05, np.abs(u) * wi)) * 0.35 * (v > 0.1)); k2 = (1 - ss(0.018, 0.034, np.abs(d + 0.030))) * (v > 0.30); c_ = mix(c_, metall(f, GOLD * 0.9, 3), k2 * 0.85); hs = hs * (1 - k) + (hh + 0.008 * k2) * k; cs = mix(cs, c_, k)
    H_ = H_ * (1 - m0) + (hs + 0.01) * m0; C = mix(C, cs, m0); f.G *= (1 - m0)[..., None]; C, t = glut(f, C, gs * m0, 0.85, 0)
    # Runenring 13,9–15,75
    m = ss(13.88, 13.92, f.r) * (1 - ss(15.72, 15.76, f.r)); H_ = H_ * (1 - m) + m * (0.044 + 0.004 * st); C = mix(C, ob, m); f.G *= (1 - m)[..., None]; q = Z.Blatt(2560, 720); [Z.rune(q, g_, (i + 0.5) / 4, 0.5, 0.70, 0.020) for i, g_ in enumerate((3, 9, 6, 1))]; k = f.bildlage(q.feld(1.2), a, (f.r - 13.98) / 1.68) * m; C, t = glut(f, C, k, 1.0); H_ -= t; q = Z.Blatt(2560, 720); [q.flaeche([(i / 4 + sx * 0.008, 0.5), (i / 4, 0.5 - 0.16), (i / 4 - sx * 0.008, 0.5), (i / 4, 0.5 + 0.16)]) for i in range(5) for sx in (1,)]; k = f.bildlage(q.feld(0.8), a, (f.r - 13.98) / 1.68) * m; H_ += k * 0.012; C = mix(C, metall(f, GOLD, 4), k)
    # Acht große Flammenblätter 16,2–25,1 auf den Achsen 22,5° + 45°
    d = flamme(x2, y2, 16.15, 25.12, 4.15); H_, C = einlage(f, H_, C, d, 0, granat(f, 7), metall(f, GOLD, 7), None, 0.002, 0.075); d1 = d + 0.52; H_, C = einlage(f, H_, C, d1, 0, ob * 1.15, metall(f, GOLD, 8), None, 0.004, 0.050); k = 1 - ss(0.030, 0.060, np.abs(d1 + 0.20)); C, t = glut(f, C, k, 1.0); H_ -= t
    # darin: Drachenauge (unter den Becken verdeckt)
    q = np.hypot(x2 - 20.8, y2); H_, C = einlage(f, H_, C, q - 1.62, 0, granat(f, 9), metall(f, GOLD, 9), None, 0.004, 0.06); C, t = glut(f, C, 1 - ss(-0.03, 0.04, np.maximum(np.abs(y2) - 0.30 * np.sqrt(np.clip(1 - ((x2 - 20.8) / 1.35) ** 2, 0, 1)), np.abs(x2 - 20.8) - 1.35)), 0.9); H_ -= t
    # Rundschilde auf den Achsen 45°: Standplatz der Drachenzähne
    q = np.hypot(x - 18.5, y); m = 1 - ss(2.14, 2.18, q); f.G *= (1 - m)[..., None]; H_, C = einlage(f, H_, C, q - 2.12, 0, ob, metall(f, GOLD, 10), None, 0.004, 0.075); w = np.arctan2(y, x - 18.5); z12 = ((w / tau * 12) % 1 - 0.5) * tau / 12; X, Y = q * np.cos(z12), q * np.sin(z12); H_, C = einlage(f, H_, C, flamme(X, Y, 1.12, 1.98, 0.17), 0, granat(f, 11), metall(f, GOLD, 11), None, 0.004, 0.026); H_, C = einlage(f, H_, C, q - 1.02, 0, granat(f, 12), metall(f, GOLD, 12), None, 0.004, 0.045); C, t = glut(f, C, 1 - ss(0.025, 0.05, np.abs(q - 0.80)), 0.9); H_ -= t
    # Kettenband 25,2–26,65
    m = ss(25.18, 25.22, f.r) * (1 - ss(26.62, 26.66, f.r)); H_ = H_ * (1 - m) + m * 0.030; C = mix(C, ob * 0.7, m); f.G *= (1 - m)[..., None]; nk = 6; rm = 25.92
    for lage_ in (0, 1):
        u = (((a * nk + 0.5 * lage_) % 1) - 0.5) * al * rm / nk; v = f.r - rm; l, b, dr = (0.60, 0.40, 0.135) if lage_ else (0.52, 0.0, 0.13); d = np.abs(np.hypot(np.maximum(np.abs(u) - (l - b), 0), v) - b) - dr if lage_ else np.hypot(np.maximum(np.abs(u) - l + 0.1, 0), v) - dr
        k = 1 - ss(-0.012, 0.012, d); sch = (1 - ss(0.0, 0.10, d)) * m; C *= (1 - 0.6 * sch * (1 - k))[..., None]; H_ = H_ * (1 - k * m) + (0.050 + 0.10 * np.sqrt(np.clip(-d, 0, dr))) * k * m; C = mix(C, metall(f, GOLD, 13 + lage_) * (0.75 + 1.8 * np.clip(-d, 0, dr))[..., None], k * m)
    for rr, br, s_ in ((6.62, 0.13, 1), (9.35, 0.055, 2), (13.90, 0.075, 3), (15.75, 0.075, 4), (25.18, 0.06, 5), (26.66, 0.06, 6)): H_, C = leiste(f, H_, C, rr, br, s_)
    ruh = ss(0.45, 0.78, fbm(f.x * 0.6, f.y * 0.6, 5, 13) + 0.18 * ss(24, 30, f.r)) * 0.42 * (1 - np.clip(f.G.max(-1) * 3, 0, 1)); C = mix(C, lin('5a4e4a') * (0.7 + 0.6 * st)[..., None], ruh * (1 - m0 * 0.6)); f.H, f.C = H_, C; S = fertig(f)
    # Mitte: Drache, der sich um die Sonne aus Lava ringelt
    f = Feld('flach', 1024, 1024, halb=r0); st = fbm(f.x * 9, f.y * 9, 4, 9); ob = obsi(f, 3); H_ = 0.044 + 0.004 * st; C = ob.copy(); s2 = 0.5 / r0; w = f.a
    z16 = ((w / tau * 16) % 1 - 0.5) * tau / 16; X, Y = f.r * np.cos(z16), f.r * np.sin(z16); H_, C = einlage(f, H_, C, flamme(X, Y, 1.62, 2.75, 0.24), 0, granat(f, 2), metall(f, GOLD, 2), None, 0.004, 0.03)
    g = fbm(f.x * 1.7, f.y * 1.7, 5, 12); z1, z2, z3 = zellen(f.x * 1.9 + (g - 0.5) * 2, f.y * 1.9, 13); kr = ss(0.05, 0.40, z2 + (g - 0.5) * 0.6); hs = np.clip(1 - kr * 0.75 + (g - 0.5) * 0.5, 0, 1); m = 1 - ss(1.42, 1.46, f.r); C = mix(C, mix(mix(lin('2c0c06') * np.ones_like(C), GLUT, hs), HEISS, ss(0.8, 1, hs) * 0.7), m); f.G += (m * (0.12 + 0.88 * hs))[..., None] * mix(lin('ff4408') * np.ones_like(C), lin('ffb040'), hs) * 0.95; H_ = H_ * (1 - m) + m * (0.03 + 0.015 * kr)
    P = [(math.cos(t) * rr, math.sin(t) * rr) for t, rr in ((0.72 * tau + 1.70 * tau * i / 220, 4.95 - 1.75 * (i / 220) ** 1.15 + 0.16 * math.sin(i * 0.30)) for i in range(221))]; br = [0.06 + 0.50 * math.sin(pi * min(1, (i / 220) ** 0.62)) ** 0.9 * (1 if i < 190 else 1 - 0.35 * (i - 190) / 30) for i in range(221)]   # Leib: Schwanz außen, Kopf innen
    dm, tm = np.full(f.r.shape, 9, F), np.zeros(f.r.shape, F); bm_ = np.zeros(f.r.shape, F); sd = np.zeros(f.r.shape, F)
    for i in range(0, 220, 2):
        (ax, ay), (bx, by) = P[i], P[i + 2]; d_, t_ = strecke(f.x, f.y, ax, ay, bx, by); q = br[i] + (br[i + 2] - br[i]) * t_; v = d_ - q; neu_ = v < dm; dm = np.where(neu_, v, dm); tm = np.where(neu_, i + 2 * t_, tm); bm_ = np.where(neu_, q, bm_); l = math.hypot(bx - ax, by - ay); sd = np.where(neu_, ((f.x - ax) * (by - ay) - (f.y - ay) * (bx - ax)) / l, sd)
    k = 1 - ss(0.02, 0.24, dm); C = C * (1 - 0.7 * k)[..., None]; H_ -= 0.012 * k; kz = tm / 220   # Schattenfuge
    za = (np.abs(((tm * 0.34) % 1) - 0.5) * 2); rk = np.where(sd > 0, dm - 0.30 * (1 - za) * ss(0.05, 0.2, kz) * (1 - ss(0.86, 0.95, kz)), 9); k = 1 - ss(-0.015, 0.015, rk); H_ = H_ * (1 - k) + 0.055 * k; C = mix(C, metall(f, GOLD, 5) * 0.85, k)   # Rückenkamm
    k = 1 - ss(-0.015, 0.015, dm); quer = np.clip(sd / np.maximum(bm_, 0.05), -1, 1); wo_ = np.sqrt(np.clip(1 - quer ** 2, 0, 1)); q1, q2 = tm * 0.42, quer * 2.6; sx, sy = ((q1 + 0.5 * (np.floor(q2) % 2)) % 1) - 0.5, (q2 % 1) - 0.5; schu = np.hypot(sx * 1.05, sy) ; bauch = quer < -0.52; ri = np.where(bauch, np.abs(((tm * 0.55) % 1) - 0.5) * 2, 1 - ss(0.36, 0.52, schu)); c_ = np.where(bauch[..., None], metall(f, lin('d8a048'), 6), mix(GOLD * 0.42 * np.ones_like(C), metall(f, GOLD, 7) * 1.25, ri)) * (0.55 + 0.6 * wo_)[..., None]; H_ = H_ * (1 - k) + (0.050 + 0.055 * wo_ + 0.008 * ri) * k; C = mix(C, c_, k); f.G *= (1 - k)[..., None]
    (hx, hy), (vx, vy) = P[220], P[212]; w0 = math.atan2(hy - vy, hx - vx) - 0.25; X, Y = (f.x - hx) * math.cos(w0) + (f.y - hy) * math.sin(w0), -(f.x - hx) * math.sin(w0) + (f.y - hy) * math.cos(w0)   # Kopf in eigener Lage: X nach vorn
    def form(pk, dick=0.0): pk = [(u * 1.42, v * 1.42) for u, v in pk]; q = Z.Blatt(1024); q.flaeche([(0.5 + s2 * (hx + u * math.cos(w0) - v * math.sin(w0)), 0.5 - s2 * (hy + u * math.sin(w0) + v * math.cos(w0))) for u, v in pk]); return q.feld(0.8 + dick)
    KOPF = [(-0.45, 0.42), (0.10, 0.62), (0.55, 0.50), (0.95, 0.40), (1.42, 0.34), (1.62, 0.16), (1.55, 0.02), (1.25, 0.04), (0.85, -0.02), (0.55, -0.12), (0.95, -0.24), (1.30, -0.22), (1.42, -0.32), (1.20, -0.46), (0.70, -0.50), (0.15, -0.52), (-0.45, -0.40)]; HOERNER = [[(0.05, 0.50), (-0.35, 0.95), (-0.95, 1.25), (-1.55, 1.22), (-1.05, 1.02), (-0.60, 0.70), (-0.35, 0.40)], [(-0.15, 0.10), (-0.70, 0.62), (-1.30, 0.72), (-1.75, 0.55), (-1.20, 0.48), (-0.70, 0.26), (-0.40, 0.0)], [(-0.10, -0.45), (-0.45, -0.78), (-0.85, -0.86), (-0.55, -0.60), (-0.40, -0.35)]]
    k = np.clip(sum(form(p_, 3) for p_ in [KOPF] + HOERNER), 0, 1); C = C * (1 - 0.8 * k)[..., None]
    for p_ in HOERNER: k = form(p_); H_ = H_ * (1 - k) + 0.085 * k; C = mix(C, metall(f, lin('e0b868'), 8), k)
    k = form(KOPF); H_ = H_ * (1 - k) + 0.105 * k; C = mix(C, metall(f, GOLD, 9) * 1.15, k); f.G *= (1 - k)[..., None]; k = form([(0.30, 0.22), (0.52, 0.30), (0.74, 0.22), (0.52, 0.13)]); C, t = glut(f, C, k, 1.0); k = np.clip(sum(form(p_) for p_ in ([(0.98, 0.04), (1.05, -0.16), (1.12, 0.04)], [(1.24, 0.04), (1.32, -0.18), (1.40, 0.02)], [(1.10, -0.23), (1.17, -0.06), (1.24, -0.23)])), 0, 1); C = mix(C, lin('fff0d0'), k); H_ += 0.02 * k
    m = ss(5.38, 5.41, f.r) * (1 - ss(6.24, 6.27, f.r)); H_ = H_ * (1 - m) + m * (0.044 + 0.004 * st); C = mix(C, ob, m); f.G *= (1 - m)[..., None]; q = Z.Blatt(4096, 112); [Z.rune(q, (5 * i + 2) % 12, (i + 0.5) / 36, 0.5, 0.74, 5.4 / 4096) for i in range(36)]; k = f.bildlage(q.feld(0.8), 1 - ((f.a / tau - 0.25) % 1), (f.r - 5.44) / 0.78) * m; C, t = glut(f, C, k, 1.0); H_ -= t
    for rr, br_ in ((1.50, 0.07), (5.36, 0.055), (6.36, 0.13)): H_, C = leiste(f, H_, C, rr, br_, 5)
    f.H, f.C = H_, C; schreibe('boden5', S, fertig(f)); zeig('boden5', R, r0, n)
if __name__ == '__main__':
    for a in sys.argv[1:]: globals()['arena' + a]()
