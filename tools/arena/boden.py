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
if __name__ == '__main__':
    for a in sys.argv[1:]: globals()['arena' + a]()
