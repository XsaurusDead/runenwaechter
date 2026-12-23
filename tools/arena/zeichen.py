# Gravuren und Muster als Graubilder (weiß = Linie), gezeichnet mit vierfacher Kantenglättung
import math, random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
pi, tau = math.pi, math.tau
class Blatt:
    def __init__(s, b, h=None, fein=3): s.b, s.h, s.f = b, h or b, fein; s.im = Image.new('L', (s.b * fein, s.h * fein), 0); s.d = ImageDraw.Draw(s.im)
    def p(s, l): return [(x * s.b * s.f, y * s.h * s.f) for x, y in l]
    def linie(s, l, br, w=255, zu=False):   # l in 0..1, br in Anteilen der Breite; runde Enden
        q = s.p(l + ([l[0]] if zu else [])); B = br * s.b * s.f; s.d.line(q, fill=w, width=max(1, round(B)), joint='curve'); [s.d.ellipse((x - B / 2, y - B / 2, x + B / 2, y + B / 2), fill=w) for x, y in (q if len(q) < 400 else q[::3])]; return s
    def flaeche(s, l, w=255): s.d.polygon(s.p(l), fill=w); return s
    def kreis(s, x, y, r, br=None, w=255, n=160): return s.linie([(x + r * math.cos(tau * i / n), y + r * s.b / s.h * math.sin(tau * i / n)) for i in range(n)], br, w, True) if br else s.flaeche([(x + r * math.cos(tau * i / n), y + r * s.b / s.h * math.sin(tau * i / n)) for i in range(n)], w)
    def feld(s, weich=0.6): im = s.im.resize((s.b, s.h), Image.LANCZOS); im = im.filter(ImageFilter.GaussianBlur(weich)) if weich else im; return np.asarray(im, np.float32) / 255
def spirale(x, y, r, um=2.4, a0=0.0, sinn=1, n=90, seite=1.0): return [(x + r * (i / n) ** 0.85 * math.cos(a0 + sinn * tau * um * i / n), y + seite * r * (i / n) ** 0.85 * math.sin(a0 + sinn * tau * um * i / n)) for i in range(n + 1)]
def triskele(b, x, y, r, br, a0=-pi / 2, w=255):
    q = b.b / b.h
    for k in range(3): a = a0 + tau * k / 3; b.linie(spirale(x + math.cos(a) * r * 0.5, y + q * math.sin(a) * r * 0.5, r * 0.46, 2.1, a + pi * 0.9, 1, seite=q), br, w)
# Runen aus Strichen (Raster 0..2 × 0..4)
RUNEN = [[(0, 0, 0, 4), (0, 0, 2, 1.4), (2, 1.4, 0, 2.6)], [(0, 0, 0, 4), (0, 0, 2, 1), (2, 1, 2, 4)], [(1, 0, 1, 4), (0, 1.2, 1, 0), (2, 1.2, 1, 0)], [(0, 0, 0, 4), (2, 0, 2, 4), (0, 1.3, 2, 2.7)], [(1, 0, 1, 4), (1, 0, 2, 1.2), (1, 1.4, 2, 2.6)], [(0, 0, 2, 4), (2, 0, 0, 4)], [(1, 0, 1, 4), (0, 2.6, 2, 1.4)], [(0, 0, 2, 2), (2, 2, 0, 4)], [(0, 4, 0, 1), (0, 1, 1, 0), (1, 0, 2, 1), (2, 1, 2, 4), (0, 2.4, 2, 2.4)], [(1, 0, 2, 1.2), (2, 1.2, 1, 2.4), (1, 2.4, 0, 1.2), (0, 1.2, 1, 0), (0.2, 4, 1, 2.4), (1.8, 4, 1, 2.4)], [(0, 0, 0, 4), (0, 0, 2, 0.9), (0, 1.5, 2, 2.4)], [(1, 0, 1, 4), (1, 1.4, 0, 0), (1, 1.4, 2, 0)]]
def rune(b, nr, x, y, g, br, w=255, dreh=0.0):   # g = Höhe in 0..1 (der Blatthöhe), Mitte x/y
    q = b.h / b.b
    for a, c, d, e in RUNEN[nr % len(RUNEN)]:
        P = [((u - 1) * g * 0.25, (v - 2) * g * 0.25) for u, v in ((a, c), (d, e))]; b.linie([(x + (u * math.cos(dreh) - v * math.sin(dreh)) * q, y + u * math.sin(dreh) + v * math.cos(dreh)) for u, v in P], br, w)
def flechtband(b, y, h, n, br, w=255, x0=0.0, x1=1.0, lueck=1.9):   # waagerechtes Band aus zwei umschlungenen Strängen, mit Lücken an den Kreuzungen (unten/oben im Wechsel)
    N = 40 * n; q = lambda s, i: (x0 + (x1 - x0) * i / N, y + s * h / 2 * math.sin(tau * n / 2 * i / N))
    for k in range(-1, n + 2):   # Kreuzungen bei i = 40·k (etwas über beide Enden hinaus, das Blatt schneidet ab)
        for s in ((1, -1) if k % 2 else (-1, 1)):
            a, e = 40 * k, 40 * k + 40; l = [q(s, i) for i in range(a - 14, e - 13)]; b.linie(l, br * lueck, 0); b.linie(l, br, w)
