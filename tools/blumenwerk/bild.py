# bild.py <Ordner> : malt blumen.png (1024²): Blütenblätter, Blätter, Halm, Stiel und Blütenmitte als helle Zeichnung, die Farbe kommt aus den Ecken
import numpy as np, sys; from PIL import Image; from scipy.ndimage import gaussian_filter as G
rng = np.random.default_rng(4); S = 3; B = np.full((1024, 1024, 3), 0.80)
K = {'mohn': (0, 0, 320, 320), 'strahl': (320, 0, 160, 320), 'rund': (480, 0, 256, 320), 'klee': (736, 0, 256, 256), 'blatt': (0, 336, 256, 512), 'halm': (272, 336, 96, 512), 'fieder': (384, 336, 128, 256), 'stiel': (528, 336, 64, 512), 'mitte': (608, 336, 192, 192), 'glocke': (816, 336, 128, 192)}
def feld(w, h): y, x = np.mgrid[0:h * S, 0:w * S]; return (x + 0.5) / (w * S) * 2 - 1, (y + 0.5) / (h * S)   # s quer -1..1, t längs 0 (Ansatz) .. 1 (Spitze)
def rausch(s, k, seed=0): r = np.random.default_rng(seed).normal(0, 1, s.shape); r = G(r, (k[0] * S, k[1] * S)); return r / r.std()
def linie(d, b): return np.exp(-(d / b) ** 2)
def mal(n, W, warm=None):   # W Helligkeit, warm: Farbstich (h, w, 3)
    x, y, w, h = K[n]; F = np.repeat(np.clip(W, 0.05, 1)[..., None], 3, 2)
    if warm is not None: F = np.clip(F * warm, 0, 1)
    B[y:y + h, x:x + w] = F.reshape(h, S, w, S, 3).mean((1, 3))
s, t = feld(*K['mohn'][2:]); win = np.arctan2(s * 1.05, t + 0.10); r = np.hypot(s, t + 0.1)   # Fächeradern, leichte Knitter
V = sum(linie(win - w + 0.02 * np.sin(r * 9 + w * 30), 0.010 + 0.006 * abs(w)) * (r > a) for w, a in [(q, 0.05 + 0.25 * (i % 2) + 0.2 * (i % 4 == 1)) for i, q in enumerate(np.linspace(-1.25, 1.25, 41))]); kn = rausch(s, (16, 5), 1) * 0.5 + rausch(s, (5, 2), 2) * 0.35
mal('mohn', 0.86 - 0.12 * V + 0.050 * kn * np.clip(t * 1.6, 0, 1) - 0.10 * np.clip(0.35 - t, 0, 1) + 0.08 * np.clip(t - 0.75, 0, 1) * 2)
s, t = feld(*K['strahl'][2:]); q = s + 0.03 * np.sin(t * 5); V = linie(q, 0.05) * 0.5 + linie(np.abs(q) - 0.42, 0.07) + linie(np.abs(q) - 0.75, 0.05) * 0.5
mal('strahl', 0.93 - 0.15 * V * (1 - 0.6 * t) - 0.20 * np.exp(-t / 0.10) + 0.02 * rausch(s, (20, 1.2), 3), np.stack([np.ones_like(t), 1 - 0.02 * V, 1 - 0.22 * np.exp(-t / 0.12)], 2))
s, t = feld(*K['rund'][2:]); win = np.arctan2(s * 0.9, t + 0.15); r = np.hypot(s, t); V = sum(linie(win - w - 0.05 * np.sin(r * 5 + w * 9), 0.011) * (r > a) for w, a in [(q, 0.02 + 0.3 * (i % 2)) for i, q in enumerate(np.linspace(-1.0, 1.0, 19))])
mal('rund', 0.88 - 0.26 * V * np.clip(1.15 - t, 0, 1) + 0.03 * rausch(s, (12, 4), 5) + 0.06 * t)
s, t = feld(*K['klee'][2:]); V = linie(s, 0.03) + sum(linie(t - a - 0.62 * np.abs(s) ** 0.9, 0.012) * (np.abs(s) > 0.02) * 0.6 for a in np.linspace(-0.4, 0.95, 16)); w = linie(t - 0.30 - 0.42 * np.sqrt(np.abs(s) + 0.01) * (1 - 0.35 * np.abs(s)), 0.055)
mal('klee', 0.66 - 0.10 * V + 0.30 * w + 0.03 * rausch(s, (4, 4), 6), np.stack([1 + 0.10 * w, np.ones_like(t), 1 + 0.55 * w], 2))
def adern(s, t, zahl, steil, dicke): return sum(linie(t - a - steil * np.abs(s) ** 1.25, dicke * (1.15 - 0.6 * np.abs(s))) for a in np.linspace(-0.35, 0.96, zahl))
s, t = feld(*K['blatt'][2:]); mr = linie(s, 0.045 * (1.25 - t)); A = adern(s, t, 13, 0.20, 0.0075); Z = np.abs(((t - 0.20 * np.abs(s) ** 1.25 + 0.35) / (1.31 / 12)) % 1 - 0.5)
mal('blatt', 0.60 + 0.26 * mr + 0.15 * A + 0.16 * (0.5 - Z) * (1 - mr) * -1 + 0.10 * Z + 0.035 * rausch(s, (3, 3), 7) - 0.10 * np.clip(np.abs(s) - 0.85, 0, 1) * 4, np.stack([1 + 0.12 * (mr + 0.5 * A), np.ones_like(t), 1 - 0.10 * mr], 2))
s, t = feld(*K['halm'][2:]); V = sum(linie(s - a, 0.035) for a in np.linspace(-0.86, 0.86, 9)); mal('halm', 0.72 - 0.10 * V + 0.16 * linie(s, 0.09) + 0.03 * rausch(s, (40, 1), 8) + 0.10 * np.abs(s))
s, t = feld(*K['fieder'][2:]); mal('fieder', 0.66 + 0.22 * linie(s, 0.07) + 0.14 * adern(s, t, 11, 0.16, 0.014) + 0.03 * rausch(s, (3, 3), 9))
s, t = feld(*K['stiel'][2:]); mal('stiel', 0.70 + 0.05 * rausch(s, (60, 1.6), 10) + 0.12 * linie(s + 0.3, 0.25) - 0.10 * np.clip(np.abs(s) - 0.5, 0, 1))
s, t = feld(*K['mitte'][2:]); P = np.array([(np.sqrt(i / 260) * np.cos(i * 2.39996), np.sqrt(i / 260) * np.sin(i * 2.39996)) for i in range(420)]); y = t * 2 - 1; d = np.full(s.shape, 9.0)
for p in P: d = np.minimum(d, np.hypot(s - p[0], y - p[1]))
mal('mitte', 0.45 + 0.50 * np.exp(-(d / 0.030) ** 2) + 0.05 * np.hypot(s, y))
s, t = feld(*K['glocke'][2:]); fl = sum(np.exp(-(((s - a) / 0.09) ** 2 + ((t - b) / 0.035) ** 2)) for a, b in ((-0.2, 0.62), (0.15, 0.70), (0.3, 0.55), (-0.05, 0.50), (-0.35, 0.74), (0.02, 0.80))); mal('glocke', 0.80 + 0.12 * linie(np.abs(s) - 0.5, 0.18) - 0.30 * np.clip(fl, 0, 1) - 0.10 * linie(s, 0.05) + 0.10 * t, np.stack([np.ones_like(t), 1 - 0.15 * np.clip(fl, 0, 1), 1 - 0.3 * np.clip(fl, 0, 1)], 2))
o = sys.argv[1]; I = Image.fromarray((np.clip(B, 0, 1) * 255).round().astype(np.uint8)); I.save(o + '/blumen.png'); I.save(o + '/blumen.webp', quality=90, method=6); I.resize((512, 512), Image.LANCZOS).save(o + '/blumen_mobil.webp', quality=88, method=6)
import json; json.dump(K, open(o + '/kacheln.json', 'w')); print('Bild', {k: round(float(B[y:y + h, x:x + w].mean()), 2) for k, (x, y, w, h) in K.items()})
