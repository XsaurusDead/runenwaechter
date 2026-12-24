# Hieroglyphen, Friese und Wandmalereien für die Arena der Ebene 4 (gezeichnet mit zeichen.Blatt bzw. direkt in Farbe)
import math, random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
import zeichen as Z
pi, tau = math.pi, math.tau
bog = lambda x, y, rx, ry, a0, a1, n=16: [(x + rx * math.cos(a0 + (a1 - a0) * i / n), y + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def glyphe(q, nr, x, y, g, br=0.0):   # q = Blatt; g = halbe Höhe in Anteilen der Bildbreite; Raster u, v in -1..1 (v nach unten)
    s = q.b / q.h; P = lambda l: [(x + u * g, y + s * v * g) for u, v in l]; b = br or g * 0.17; L = lambda l, k=1.0, w=255, zu=False: q.linie(P(l), b * k, w, zu); F = lambda l, w=255: q.flaeche(P(l), w); nr %= 14
    if nr == 0: L(bog(0, -0.52, 0.30, 0.42, 0, tau, 24), zu=True); L([(0, -0.08), (0, 0.95)], 1.2); L([(-0.52, 0.06), (0.52, 0.06)], 1.2)   # Ankh
    if nr == 1:   # Horusauge
        L(bog(0, 0.12, 0.92, 0.55, pi * 1.02, pi * 1.98)); L(bog(0, -0.32, 0.92, 0.42, pi * 0.12, pi * 0.88)[::-1]); F(bog(0.02, -0.12, 0.24, 0.24, 0, tau)); L(bog(0, -0.18, 1.0, 0.62, pi * 1.08, pi * 1.92), 1.3); L([(-0.12, 0.12), (-0.18, 0.85)]); L([(0.18, 0.12), (0.42, 0.55), (0.80, 0.72), (0.98, 0.48), (0.82, 0.32), (0.66, 0.46)])
    if nr == 2: [L([(-0.9 + 0.3 * i, v + (0.16 if i % 2 else -0.16)) for i in range(7)]) for v in (-0.55, 0, 0.55)]   # Wasser
    if nr == 3: F([(-0.62, -0.66), (-0.36, -0.92), (-0.08, -0.80), (0.06, -0.42), (0.40, -0.02), (0.92, 0.72), (0.58, 0.62), (0.30, 0.40), (0.10, 0.46), (0.12, 0.84), (-0.06, 0.84), (-0.08, 0.44), (-0.36, 0.16), (-0.44, -0.40), (-0.84, -0.50)]); q.kreis(*P([(-0.36, -0.68)])[0], g * 0.07, w=0); L([(-0.34, 0.92), (0.40, 0.92)])   # Falke
    if nr == 4:   # Skarabäus
        F(bog(0, 0.20, 0.44, 0.58, 0, tau, 28)); F(bog(0, -0.52, 0.30, 0.22, 0, tau, 20)); L([(0, -0.24), (0, 0.76)], 0.55, 0); L([(-0.42, -0.14), (0.42, -0.14)], 0.55, 0)
        for e in (-1, 1): L([(e * 0.26, -0.60), (e * 0.62, -0.78), (e * 0.44, -1.0)], 0.8); L([(e * 0.42, 0.08), (e * 0.84, 0.0), (e * 0.90, 0.30)], 0.8); L([(e * 0.38, 0.50), (e * 0.78, 0.66), (e * 0.70, 0.98)], 0.8)
    if nr == 5: L(bog(0, 0, 0.66, 0.66, 0, tau, 28), 1.1, zu=True); F(bog(0, 0, 0.18, 0.18, 0, tau))   # Sonne
    if nr == 6: F([(-0.10, 0.95), (-0.24, -0.30), (-0.10, -0.85), (0.22, -0.95), (0.36, -0.55), (0.22, 0.10), (0.08, 0.95)]); L([(0.02, 0.8), (0.06, -0.70)], 0.5, 0)   # Feder
    if nr == 7: L([(0.0, 0.78), (0.0, -0.62), (-0.40, -0.90), (-0.56, -0.62)], 1.1); L([(-0.18, 0.96), (0.0, 0.76), (0.18, 0.96)]); L([(0, -0.62), (0.26, -0.80)])   # Was-Zepter
    if nr == 8: L([(0, 0.9), (0, -0.7)], 2.4); [L([(-0.46, v), (0.46, v)], 1.0) for v in (-0.86, -0.60, -0.34, -0.08)]; L([(-0.40, 0.94), (0.40, 0.94)], 1.1)   # Djed
    if nr == 9: L([(-0.94, -0.28), (-0.72, -0.52), (-0.50, -0.30), (-0.42, 0.16), (-0.12, 0.34), (0.18, 0.10), (0.46, 0.30), (0.94, 0.22)], 1.3); L([(-0.80, -0.56), (-0.86, -0.86)], 0.7); L([(-0.66, -0.56), (-0.58, -0.86)], 0.7)   # Hornviper
    if nr == 10: [F([(0, 0.34), (0.98 * math.sin(w) - 0.10 * math.cos(w), 0.34 - 0.98 * math.cos(w) - 0.10 * math.sin(w)), (1.16 * math.sin(w), 0.34 - 1.16 * math.cos(w)), (0.98 * math.sin(w) + 0.10 * math.cos(w), 0.34 - 0.98 * math.cos(w) + 0.10 * math.sin(w))]) for w in (-1.0, -0.5, 0, 0.5, 1.0)]; L([(0, 0.34), (0, 0.98)], 0.9); L(bog(0, 0.34, 0.3, 0.16, 0, pi))   # Lotus
    if nr == 11: F([(-0.10, -0.95), (0.20, -0.92), (0.26, -0.62), (0.12, -0.46), (0.40, -0.10), (0.34, 0.44), (0.62, 0.92), (-0.62, 0.92), (-0.60, 0.42), (-0.22, 0.30), (-0.30, -0.24), (-0.12, -0.46), (-0.24, -0.66)]); L([(-0.20, 0.10), (-0.74, -0.10)], 0.9)   # sitzende Figur
    if nr == 12: F(bog(0, 0.12, 0.78, 0.62, 0, pi)); F(bog(0, -0.22, 0.40, 0.44, pi, tau))   # Korb und Brot
    if nr == 13: L([(-0.92, 0.86), (-0.30, 0.86), (-0.30, -0.10), (0.10, -0.62), (0.52, -0.62), (0.52, -0.92)], 1.0); L([(0.10, -0.62), (0.10, 0.86), (0.66, 0.86)], 1.0)   # Beine
def spalte(b, h, anz, saat=1, fein=1.2, rahmen=True):   # senkrechte Schriftspalte
    q = Z.Blatt(b, h); r = random.Random(saat); l = [r.randrange(14) for _ in range(anz)]; [l.__setitem__(i, (l[i] + 3) % 14) for i in range(1, anz) if l[i] == l[i - 1]]; [glyphe(q, n, 0.5, (i + 0.5) / anz, 0.34) for i, n in enumerate(l)]
    if rahmen: [q.linie([(x, 0), (x, 1)], 0.022) for x in (0.05, 0.95)]
    return q.feld(fein)
def zeile(b, h, anz, saat=1, fein=1.2):   # waagerechte Schriftzeile
    q = Z.Blatt(b, h); r = random.Random(saat); l = [r.randrange(14) for _ in range(anz)]; [l.__setitem__(i, (l[i] + 5) % 14) for i in range(1, anz) if l[i] == l[i - 1]]; [glyphe(q, n, (i + 0.5) / anz, 0.5, 0.33 * h / b) for i, n in enumerate(l)]; [q.linie([(0, y), (1, y)], 0.018 * h / b * 2) for y in (0.05, 0.95)]; return q.feld(fein)

# ------------------------------------------------------------------ Farbige Malerei
LAPIS, TUERK, ROT, GOLD, KREIDE, SCHW, HAUT, GRUEN, PUTZ = '#1f3f94', '#1f9a90', '#a83420', '#d9a236', '#f0e4c4', '#1c1a20', '#9a4a26', '#2c7048', '#dcbb84'
class Bunt:
    def __init__(s, b, h, grund=PUTZ, fein=2): s.b, s.h, s.f = b, h, fein; s.im = Image.new('RGB', (b * fein, h * fein), grund); s.d = ImageDraw.Draw(s.im)
    def F(s, l, f): s.d.polygon([(x * s.f, y * s.f) for x, y in l], fill=f)   # Koordinaten in Bildpunkten
    def L(s, l, f, br, zu=False): q = [(x * s.f, y * s.f) for x, y in l + ([l[0]] if zu else [])]; B = br * s.f; s.d.line(q, fill=f, width=max(1, round(B)), joint='curve'); [s.d.ellipse((x - B / 2, y - B / 2, x + B / 2, y + B / 2), fill=f) for x, y in q]
    def K(s, x, y, r, f, rand=None, br=0): s.F(bog(x, y, r, r, 0, tau, 40), f); rand and s.L(bog(x, y, r, r, 0, tau, 40), rand, br)
    def R(s, x0, y0, x1, y1, f): s.F([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], f)
    def zeichen(s, nr, x, y, g, f): q = Z.Blatt(int(g * 2.4), int(g * 2.4), 2); glyphe(q, nr, 0.5, 0.5, 0.40); m = Image.fromarray((q.feld(0.4) * 255).astype(np.uint8)).resize((int(g * 2.4 * s.f),) * 2, Image.LANCZOS); s.im.paste(Image.new('RGB', m.size, f), (int((x - g * 1.2) * s.f), int((y - g * 1.2) * s.f)), m)
    def feld(s, alt=0.35, saat=3):   # Alterung: abgeplatzte Stellen zeigen den Putz
        im = np.asarray(s.im.resize((s.b, s.h), Image.LANCZOS), np.float32) / 255; r = np.random.default_rng(saat); n = sum(np.asarray(Image.fromarray((r.random((max(2, s.h // k), max(2, s.b // k))) * 255).astype(np.uint8)).resize((s.b, s.h), Image.BICUBIC), np.float32) / 255 * g for k, g in ((90, 0.45), (36, 0.3), (12, 0.25)))
        m = np.clip((n - (0.70 - alt * 0.22)) / 0.03, 0, 1)[..., None] * 0.7; p = np.array([0.80, 0.66, 0.45], np.float32) * (0.85 + 0.3 * n[..., None]); return im * (1 - m) * (0.90 + 0.2 * n[..., None]) + p * m
def lotusfries(c, x0, x1, y0, y1, n):   # stehende Lotusblüten im Wechsel mit Knospen
    w = (x1 - x0) / n; h = y1 - y0; c.R(x0, y0, x1, y1, KREIDE); c.R(x0, y1 - h * 0.10, x1, y1, ROT); c.R(x0, y0, x1, y0 + h * 0.08, LAPIS)
    for i in range(n):
        x = x0 + (i + 0.5) * w; b = y1 - h * 0.12
        for k, a in enumerate((-0.72, 0.72, -0.38, 0.38, 0.0)): l = h * (0.60 if abs(a) > 0.5 else 0.68); u, v = math.sin(a), -math.cos(a); m = (x + u * l * 0.6, b - h * 0.10 + v * l * 0.6); c.F([(x, b - h * 0.06), (m[0] - v * w * 0.11, m[1] + u * w * 0.11), (x + u * l, b - h * 0.10 + v * l), (m[0] + v * w * 0.11, m[1] - u * w * 0.11)], (LAPIS, LAPIS, TUERK, TUERK, ROT)[k])
        c.F(bog(x, b - h * 0.04, w * 0.20, h * 0.10, pi, tau), GRUEN); X = x + w / 2; c.L([(X, b), (X, b - h * 0.34)], GRUEN, w * 0.05); c.F([(X, b - h * 0.62), (X + w * 0.09, b - h * 0.40), (X, b - h * 0.28), (X - w * 0.09, b - h * 0.40)], GOLD)
def farbband(c, x0, x1, y0, y1, n, F=(LAPIS, KREIDE, ROT, KREIDE, TUERK, KREIDE)):
    c.R(x0, y0, x1, y1, SCHW); w = (x1 - x0) / n; g = (y1 - y0) * 0.10; [c.R(x0 + i * w + g * 0.5, y0 + g, x0 + (i + 1) * w - g * 0.5, y1 - g, F[i % len(F)]) for i in range(n)]
def fluegelsonne(c, x, y, b, h):   # b = halbe Spannweite
    for e in (-1, 1):
        for lage, (l0, f) in enumerate(((1.0, LAPIS), (0.66, TUERK), (0.36, ROT))):
            for i in range(14): t = i / 13; a = (x + e * (h * 0.30 + b * 0.62 * t), y - h * 0.10 - h * 0.12 * t); w = 1.25 - 0.98 * t; l = (h * 0.62 + b * 0.36 * t) * l0; u, v = e * math.cos(w), math.sin(w); br = b * 0.030; c.F([(a[0], a[1] - br), (a[0] + u * l - v * br * e, a[1] + v * l - abs(u) * br), (a[0] + u * l * 1.05, a[1] + v * l * 1.05), (a[0] + u * l + v * br * e, a[1] + v * l + abs(u) * br), (a[0], a[1] + br)], f if i % 2 else (KREIDE if lage == 1 else GOLD))
        c.L([(x + e * h * 0.2, y - h * 0.12), (x + e * b * 0.72, y - h * 0.26)], GOLD, h * 0.10)
    c.K(x, y, h * 0.32, '#e2622a', GOLD, h * 0.05)
def gott(c, x, fuss, h, kopf, rock=KREIDE, blick=1, haut=HAUT, stab=7):   # schreitende Gestalt im Profil, h = Höhe bis Scheitel
    e = blick; P = lambda l: [(x + e * u * h, fuss - v * h) for u, v in l]; gold = GOLD
    c.F(P([(-0.13, 0.0), (-0.02, 0.0), (0.0, 0.03), (-0.06, 0.05), (-0.03, 0.25), (0.0, 0.46), (-0.10, 0.46), (-0.11, 0.25), (-0.115, 0.05)]), haut); c.F(P([(0.09, 0.0), (0.22, 0.0), (0.225, 0.03), (0.15, 0.05), (0.13, 0.25), (0.09, 0.46), (-0.02, 0.46), (0.05, 0.25), (0.10, 0.05)]), haut)
    c.F(P([(-0.095, 0.50), (0.075, 0.50), (0.17, 0.29), (-0.10, 0.27)]), rock); c.F(P([(0.03, 0.50), (0.10, 0.49), (0.20, 0.27), (0.12, 0.27)]), gold); c.L(P([(-0.095, 0.505), (0.08, 0.505)]), gold, h * 0.022)
    c.F(P([(-0.085, 0.51), (0.07, 0.51), (0.085, 0.62), (0.14, 0.76), (-0.14, 0.76), (-0.095, 0.62)]), haut); c.L(P([(-0.13, 0.745), (-0.15, 0.60), (-0.10, 0.46)]), haut, h * 0.040); c.L(P([(0.13, 0.745), (0.20, 0.62), (0.30, 0.66)]), haut, h * 0.038)
    for i, f in enumerate((gold, LAPIS, TUERK, ROT)): c.F([(x + e * u, fuss - h * 0.80 + v) for u, v in bog(0, 0, h * (0.135 - i * 0.022), h * (0.082 - i * 0.017), 0, pi)], f)
    c.L(P([(0.30, 0.02), (0.30, 0.93), (0.25, 0.97)]), gold, h * 0.014); c.zeichen(0, x - e * 0.10 * h, fuss - 0.40 * h, h * 0.055, gold); [c.L(P([(u, v), (u + 0.03, v + 0.0)]), gold, h * 0.020) for u, v in ((-0.165, 0.66), (0.155, 0.69))]
    if kopf in ('falke', 'ibis', 'schakal', 'loewin'):
        c.F(P([(-0.075, 0.79), (-0.085, 0.92), (-0.055, 0.985), (0.02, 0.985), (0.045, 0.93), (0.02, 0.80)]), LAPIS); c.F(P([(0.0, 0.79), (0.04, 0.70), (0.075, 0.70), (0.05, 0.82)]), LAPIS)
        if kopf == 'falke': c.F(P([(0.0, 0.86), (0.05, 0.86), (0.095, 0.885), (0.085, 0.915), (0.06, 0.95), (0.0, 0.975)]), '#c89a58'); c.F(P([(0.07, 0.925), (0.115, 0.90), (0.10, 0.868), (0.07, 0.89)]), SCHW); c.K(*P([(0.045, 0.925)])[0], h * 0.011, SCHW); c.K(*P([(-0.01, 1.055)])[0], h * 0.062, '#e2622a', gold, h * 0.010)
        if kopf == 'schakal': c.F(P([(-0.01, 0.86), (0.04, 0.865), (0.15, 0.895), (0.155, 0.915), (0.06, 0.95), (0.02, 0.97), (0.01, 1.10), (-0.045, 0.975)]), SCHW); c.F(P([(-0.05, 0.97), (-0.045, 1.09), (-0.015, 0.98)]), SCHW); c.K(*P([(0.045, 0.932)])[0], h * 0.009, gold)
        if kopf == 'ibis': c.K(*P([(0.03, 0.915)])[0], h * 0.050, KREIDE); c.L(P([(0.06, 0.92), (0.13, 0.905), (0.18, 0.85), (0.195, 0.78)]), SCHW, h * 0.018); c.K(*P([(0.045, 0.925)])[0], h * 0.010, SCHW); c.F([(x + e * u, fuss - h * 1.045 + v) for u, v in bog(0, 0, h * 0.075, h * 0.055, 0, pi)], KREIDE); c.K(*P([(0.0, 1.075)])[0], h * 0.042, gold)
        if kopf == 'loewin': c.F(P([(-0.02, 0.85), (0.05, 0.855), (0.095, 0.88), (0.095, 0.915), (0.055, 0.945), (0.02, 0.985), (-0.02, 0.98)]), '#d8a050'); c.K(*P([(-0.015, 0.985)])[0], h * 0.022, '#d8a050'); c.K(*P([(0.05, 0.925)])[0], h * 0.009, SCHW); c.K(*P([(-0.005, 1.065)])[0], h * 0.060, '#e2622a', gold, h * 0.010)
    else:
        c.F(P([(-0.01, 0.80), (0.045, 0.835), (0.065, 0.87), (0.055, 0.95), (0.0, 0.975)]), haut); c.K(*P([(0.04, 0.92)])[0], h * 0.009, SCHW); c.F(P([(-0.09, 0.76), (-0.095, 0.93), (-0.05, 0.99), (0.03, 0.985), (0.05, 0.955), (0.0, 0.945), (-0.005, 0.80), (0.05, 0.71), (0.0, 0.70)]), gold); [c.L(P([(-0.09, 0.78 + 0.035 * i), (-0.01, 0.785 + 0.035 * i)]), LAPIS, h * 0.012) for i in range(5)]
        c.F(P([(-0.06, 0.985), (-0.07, 1.06), (-0.03, 1.13), (0.0, 1.16), (0.02, 1.12), (0.045, 1.05), (0.045, 0.98)]), KREIDE); c.F(P([(-0.075, 0.97), (-0.085, 1.12), (-0.06, 1.12), (-0.04, 1.01), (0.055, 1.01), (0.055, 0.965)]), ROT)
def barke(c, x, y, b):   # Sonnenbarke, b = halbe Länge
    c.F([(x + u * b, y + v * b) for u, v in [(-1.0, -0.42), (-0.92, -0.10), (-0.6, 0.12), (0, 0.20), (0.6, 0.12), (0.92, -0.10), (1.0, -0.42), (0.82, -0.12), (0.55, 0.0), (0, 0.05), (-0.55, 0.0), (-0.82, -0.12)]], GOLD); c.L([(x + u * b, y + v * b) for u, v in [(-0.86, -0.02), (-0.55, 0.09), (0, 0.15), (0.55, 0.09), (0.86, -0.02)]], LAPIS, b * 0.035); [c.K(x + e * b, y - b * 0.44, b * 0.06, TUERK) for e in (-1, 1)]
    c.K(x, y - b * 0.36, b * 0.24, '#e2622a', GOLD, b * 0.04); [c.L([(x + math.cos(w) * b * 0.30, y - b * 0.36 + math.sin(w) * b * 0.30), (x + math.cos(w) * b * 0.42, y - b * 0.36 + math.sin(w) * b * 0.42)], GOLD, b * 0.022) for w in (pi + pi * i / 8 for i in range(9))]
def prozession(b=1536, h=1024, leute=('falke', 'schakal', 'ibis', 'loewin'), saat=1):   # Wandbild: Götter ziehen zur Sonnenbarke
    c = Bunt(b, h); farbband(c, 0, b, 0, 34, 60); c.R(0, 34, b, 120, LAPIS); [c.zeichen(5, 40 + 72 * i, 77, 0, GOLD) if False else c.F([(40 + 72 * i + (17 if k % 2 == 0 else 7) * math.cos(k * pi / 5 - pi / 2), 77 + (17 if k % 2 == 0 else 7) * math.sin(k * pi / 5 - pi / 2)) for k in range(10)], GOLD) for i in range(int(b / 72))]; c.R(0, 120, b, 130, GOLD)
    lotusfries(c, 0, b, h - 118, h, int(b / 78)); c.R(0, h - 130, b, h - 118, SCHW); r = random.Random(saat); n = len(leute); m = b / 2; barke(c, m, 480, 165); fluegelsonne(c, m, 205, 300, 120); c.F([(m - 60, h - 130), (m - 44, 600), (m + 44, 600), (m + 60, h - 130)], KREIDE); farbband(c, m - 70, m + 70, 585, 606, 7); [c.zeichen(g, m, 650 + 70 * i, 27, LAPIS) for i, g in enumerate((4, 0, 8))]
    for i, k in enumerate(leute):
        s = -1 if i < n / 2 else 1; j = i if s < 0 else n - 1 - i; x = (165 + j * 290) if s < 0 else b - 165 - j * 290; gott(c, x, h - 132, 590, k, (KREIDE, TUERK, KREIDE, ROT)[(i + saat) % 4], -s, HAUT if i % 2 else '#7c3a20'); [c.zeichen(r.randrange(14), x + (-s) * 142, 180 + 62 * q, 22, (LAPIS, ROT, SCHW)[q % 3]) for q in range(4)]
    return c.feld(0.12, saat)
def sockelband(b=1536, h=256): c = Bunt(b, h); lotusfries(c, 0, b, 40, h - 40, 14); farbband(c, 0, b, 0, 40, 48); farbband(c, 0, b, h - 40, h, 48); return c.feld(0.25, 5)
def kehlband(b=1536, h=256):   # Hohlkehle: stehende Palmblätter
    c = Bunt(b, h, KREIDE); n = 48; w = b / n
    for i in range(n): f = (LAPIS, ROT, TUERK, GOLD)[i % 4]; c.F([(i * w + 2, h), (i * w + 2, h * 0.14), *[(i * w + w / 2 + (w / 2 - 2) * math.cos(a), h * 0.14 + h * 0.10 * math.sin(a)) for a in (pi + pi * k / 6 for k in range(7))], ((i + 1) * w - 2, h)], f); c.L([(i * w + w / 2, h), (i * w + w / 2, h * 0.16)], KREIDE, 2.2)
    return c.feld(0.2, 7)
def fluegelbild(b=1536, h=320): c = Bunt(b, h, '#c99c5c'); fluegelsonne(c, b / 2, h * 0.52, b * 0.50, h * 0.86); return c.feld(0.12, 9)
if __name__ == '__main__':
    A = '/tmp/claude-0/s/960853017375/scratchpad/bl/'; sp = lambda n, f: Image.fromarray((np.clip(f, 0, 1) * 255).astype(np.uint8)).save(A + n)
    sp('h_proz.png', prozession()); sp('h_sockel.png', sockelband()); sp('h_kehl.png', kehlband()); sp('h_flug.png', fluegelbild()); q = Z.Blatt(1400, 200); [glyphe(q, i, (i + 0.5) / 14, 0.5, 0.030) for i in range(14)]; sp('h_zeichen.png', q.feld(0.6))
