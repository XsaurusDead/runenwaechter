# Weltkarte des Globus: nimmt die Karte aus dem Sternhof-Paket (Material SH_Weltkarte in v2/assets/sternhof.glb),
# setzt ein Wappen auf den Eis-Kontinent (Ebene 2) und malt den Südost-Kontinent zur versunkenen Wüste (Ebene 4) um.
# Aufruf aus dem Projektordner:  python3 tools/globus/weltkarte.py v2/assets/sternhof.glb v2/assets/weltkarte.jpg
# Braucht numpy, pillow und scipy. Am Ende stehen Breite/Länge der Wappen (für LEVELS in v2/js/progress.js).
import sys, math, io, json, struct
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

SRC, OUT = sys.argv[1], sys.argv[2]

def map_from_glb(path, matname='SH_Weltkarte'):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
    m = next(m for m in j['materials'] if m.get('name') == matname)
    img = j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; bv = j['bufferViews'][img['bufferView']]
    o = bin0 + bv.get('byteOffset', 0); return Image.open(io.BytesIO(b[o:o + bv['byteLength']]))

im = (map_from_glb(SRC) if SRC.endswith('.glb') else Image.open(SRC)).convert('RGB'); W, H = im.size
A = np.asarray(im).astype(np.float32)
rng = np.random.default_rng(7)
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def vnoise(h, w, cell, seed):
    r = np.random.default_rng(seed); gh, gw = h // cell + 3, w // cell + 3; g = r.random((gh, gw)).astype(np.float32)
    return ndimage.zoom(g, cell, order=3)[:h, :w]

# ---------------------------------------------------------------- Wüsten-Kontinent: Küste
X0, Y0, X1, Y1 = 1560, 500, 2048, 940
sub = A[Y0:Y1, X0:X1]
landish = (sub[..., 0] > sub[..., 2] + 12)
lab, n = ndimage.label(landish)
old = lab == lab[720 - Y0, 1850 - X0]
old = ndimage.binary_fill_holes(old)
print('alte Landfläche px', int(old.sum()), 'bbox', [int(v) for v in (np.where(old.any(0))[0][[0, -1]] + X0)], [int(v) for v in (np.where(old.any(1))[0][[0, -1]] + Y0)])
h, w = old.shape
yy, xx = np.mgrid[0:h, 0:w]; gx, gy = xx + X0, yy + Y0
blob = np.zeros_like(old, dtype=np.float32)
def ell(cx, cy, rx, ry):
    return np.clip(1.0 - ((gx - cx) / rx) ** 2 - ((gy - cy) / ry) ** 2, 0, 1) > 0
ext = ell(1722, 792, 64, 54) | ell(1698, 728, 44, 44) | ell(1790, 818, 74, 36) | ell(1870, 700, 130, 110) | ell(1975, 805, 40, 40)
base = ndimage.binary_dilation(old, iterations=6) | ext
F = ndimage.gaussian_filter(base.astype(np.float32), 7)
F += (vnoise(h, w, 26, 3) - 0.5) * 0.55 + (vnoise(h, w, 9, 4) - 0.5) * 0.24 + (vnoise(h, w, 4, 5) - 0.5) * 0.08
# Grenzen nur für das Wachstum: Kompassrose und Seeweg oben, Rahmen unten, Kartennaht rechts
lineY = np.interp(gx, [1536, 1609, 1682, 1755, 1829, 1902, 1975, 2048], [680, 666, 644, 622, 592, 563, 519, 461])
allow = (gy > lineY + 34) & (gy < 852) & (gx < 2024) & (gx > 1670 + 10 * np.sin(gy / 23.0))
F -= ndimage.gaussian_filter((~allow).astype(np.float32), 6) * 0.9
land = (F > 0.5) | ndimage.binary_dilation(old, iterations=3)
land = ndimage.binary_opening(land, iterations=2) | old
land = ndimage.binary_closing(land, structure=np.ones((3, 3)), iterations=5) | old; land = ndimage.binary_fill_holes(land)
lab2, n2 = ndimage.label(land); land = lab2 == lab2[720 - Y0, 1850 - X0]
print('neue Landfläche px', int(land.sum()))
dout = ndimage.distance_transform_edt(~land)       # Abstand außerhalb des Landes
din = ndimage.distance_transform_edt(land)         # Abstand innerhalb

# Küstenbänder wie auf der Karte (von innen nach außen)
bands = [(0, 2.4, '#7a4028'), (2.4, 8.2, '#ffe3a4'), (8.2, 10.2, '#1d4f4c'), (10.2, 14.6, '#67d8d3'), (14.6, 26, '#2596a2'), (26, 36, '#1a5f7c')]
out = sub.copy()
labI, nI = ndimage.label(landish & ~old); sizes = ndimage.sum(np.ones_like(labI), labI, range(nI + 1)); isl = (sizes > 300)[labI] & (labI > 0)
protect = ndimage.binary_dilation(isl & (gy > lineY + 20), iterations=9) & (ndimage.distance_transform_edt(~land) > 12)   # Nachbarinseln behalten ihre Küste
for a, b, c in bands:
    m = (dout > a) & (dout <= b) & ~protect; out[m] = hexc(c)
# goldener Saum innen am Creme-Band (wie bei den anderen Küsten)
m = (dout > 5.6) & (dout <= 8.2); out[m] = out[m] * 0.45 + np.array(hexc('#e8bb62')) * 0.55
m = (dout > 2.4) & (dout <= 3.4); out[m] = out[m] * 0.6 + np.array(hexc('#fff4cc')) * 0.4
fade = np.clip((dout - 36) / 14, 0, 1)[..., None]; m = (dout > 36) & (dout <= 50) & ~protect
out[m] = (np.array(hexc('#1a5f7c')) * (1 - fade) + sub * fade)[m]

# ---------------------------------------------------------------- Wüsten-Kontinent: Sand, Dünen
top, bot = np.array(hexc('#f4c97c'), np.float32), np.array(hexc('#dc9e52'), np.float32)
t = np.clip((gy - 600) / 250, 0, 1)[..., None]
sand = top * (1 - t) + bot * t
sand *= (0.94 + vnoise(h, w, 40, 9)[..., None] * 0.1)
# Innenrand etwas dunkler (wie Schatten unter der Küstenlinie)
sand *= (1 - 0.1 * np.clip(1 - din / 9, 0, 1))[..., None]
out[land] = sand[land]
# Schwache Dreiecke als Struktur (die Karte zeigt so ferne Hügel)
tex = Image.new('L', (w * 2, h * 2), 0); td = ImageDraw.Draw(tex)
for k in range(26):
    cx, cy, s = rng.uniform(1680, 2000), rng.uniform(620, 840), rng.uniform(14, 30)
    px, py = (cx - X0) * 2, (cy - Y0) * 2
    td.polygon([(px - s * 2, py + s * 1.1), (px, py - s * 1.0), (px + s * 2, py + s * 1.1)], fill=255)
tex = np.asarray(tex.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255 * land
out = out * (1 - tex[..., None] * 0.07) + np.array(hexc('#fff0c0')) * tex[..., None] * 0.07

route = (np.abs(gy - lineY) < 16) & (sub[..., 0] > 205) & (sub[..., 1] > 190) & (sub[..., 2] > 110) & (sub[..., 2] < 200) & ~old & ~land
route = ndimage.binary_dilation(route, iterations=1) & (np.abs(gy - lineY) < 18) & ~land & (dout > 3)
out[route] = sub[route]
print('Seeweg-Pixel', int(route.sum()))
kseam = np.clip((gx - 2032) / 13, 0, 1)[..., None] * (~land)[..., None]
out = out * (1 - kseam) + sub * kseam
im2 = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
SS = 4
ov = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
P = lambda x, y: ((x - X0) * SS, (y - Y0) * SS)
DK = hexc('#5a2c1a') + (255,)

def dune(x, y, L, bend, wdt=2.6):
    pts = [P(x + L * (i / 12 - 0.5), y - bend * math.sin(math.pi * i / 12)) for i in range(13)]
    d.line([(px, py + 2.4 * SS) for px, py in pts], fill=hexc('#b9753a') + (225,), width=int(wdt * 1.15 * SS), joint='curve')
    d.line(pts, fill=hexc('#fff0c4') + (235,), width=int(wdt * SS * 0.8), joint='curve')
for (x, y, L, b) in [(1700, 668, 46, 7), (1915, 708, 60, 9), (1972, 735, 34, 6), (1690, 770, 40, 6), (1830, 832, 64, 8), (1958, 800, 40, 7), (1790, 762, 34, 5), (1888, 770, 30, 5), (1985, 680, 26, 5), (1760, 838, 30, 5)]:
    if land[int(y - Y0), int(x - X0)]: dune(x, y, L, b)

def pyramid(cx, by, bw, ht, cap=True):
    L_, R_, T_ = (cx - bw / 2, by), (cx + bw / 2, by), (cx + bw * 0.08, by - ht)
    M_ = (cx + bw * 0.14, by)
    d.polygon([P(*L_), P(*T_), P(*M_)], fill=hexc('#f9dea2') + (255,))
    d.polygon([P(*M_), P(*T_), P(*R_)], fill=hexc('#b87a3e') + (255,))
    # Steinlagen
    for k in range(1, 6):
        f = k / 6; y = by - ht * f
        xl = L_[0] + (T_[0] - L_[0]) * f; xm = M_[0] + (T_[0] - M_[0]) * f; xr = R_[0] + (T_[0] - R_[0]) * f
        d.line([P(xl, y), P(xm, y)], fill=hexc('#d8b070') + (255,), width=int(1.3 * SS))
        d.line([P(xm, y), P(xr, y)], fill=hexc('#93582a') + (255,), width=int(1.3 * SS))
    # Schraffur auf der Schattenseite (wie die Berge der Karte)
    for k in range(3):
        f = 0.25 + k * 0.17; x = M_[0] + (R_[0] - M_[0]) * f
        d.line([P(x + 2, by - ht * 0.12), P(x + 5, by - ht * 0.34)], fill=hexc('#fbe7b4') + (200,), width=int(1.4 * SS))
    if cap:
        f = 0.86; d.polygon([P(L_[0] + (T_[0] - L_[0]) * f, by - ht * f), P(*T_), P(R_[0] + (T_[0] - R_[0]) * f, by - ht * f)], fill=hexc('#ffd040') + (255,))
    d.line([P(*L_), P(*T_), P(*R_), P(*L_)], fill=DK, width=int(2.6 * SS), joint='curve')
    d.line([P(*T_), P(*M_)], fill=DK, width=int(1.6 * SS))

def palm(x, y, s=1.0):
    d.line([P(x, y), P(x + 2 * s, y - 9 * s), P(x + 1 * s, y - 17 * s)], fill=hexc('#6a3a1c') + (255,), width=int(2.2 * SS * s))
    tx, ty = x + 1 * s, y - 17 * s
    for a in (-160, -125, -60, -20, -90):
        r = math.radians(a); ex, ey = tx + math.cos(r) * 10 * s, ty + math.sin(r) * 6 * s + 4 * s
        d.polygon([P(tx, ty), P(ex, ey), P(tx + math.cos(r) * 5 * s, ty + math.sin(r) * 3 * s - 1.5 * s)], fill=hexc('#2f8a4a') + (255,), outline=hexc('#1c4a2c') + (255,))

# Oase mit Palmen
d.ellipse([*P(1726, 790), *P(1770, 808)], fill=hexc('#5fd6cf') + (255,), outline=hexc('#2a8c8c') + (255,), width=int(2 * SS))
d.ellipse([*P(1734, 794), *P(1752, 800)], fill=hexc('#b8f4ee') + (200,))
for (x, y, s) in [(1722, 800, 1.0), (1772, 803, 0.9), (1748, 791, 1.1), (1735, 812, 0.8)]: palm(x, y, s)
# Pyramiden
pyramid(1745, 728, 96, 64)
pyramid(1946, 676, 54, 36)
pyramid(1972, 682, 38, 25, cap=False)
pyramid(1928, 816, 58, 38)
pyramid(1976, 812, 32, 21, cap=False)
# kleine Höhleneingänge (die Wüste liegt unter der Erde)
for (x, y, r) in [(1700, 812, 9), (1984, 760, 8)]:
    d.ellipse([*P(x - r, y - r * 0.55), *P(x + r, y + r * 0.55)], fill=hexc('#3a1c12') + (255,), outline=DK, width=int(2 * SS))
    d.arc([*P(x - r - 3, y - r * 0.9), *P(x + r + 3, y + r * 0.7)], 190, 350, fill=hexc('#9a6034') + (255,), width=int(2.5 * SS))
ov = ov.resize((w, h), Image.LANCZOS)
al = np.asarray(ov).copy(); keep = ndimage.binary_erosion(land, iterations=2); al[..., 3] = (al[..., 3] * keep).astype(np.uint8); ov = Image.fromarray(al)
im2 = Image.alpha_composite(im2.convert('RGBA'), ov).convert('RGB')
im.paste(im2, (X0, Y0))

# ---------------------------------------------------------------- Wappen (Stern, Ringe, Symbol) im Stil der Karte
def emblem(cx, cy, disc, icon):
    R = 30; S2 = 4; N = int(80 * 2 * S2); c0 = N / 2
    e = Image.new('RGBA', (N, N), (0, 0, 0, 0)); g = ImageDraw.Draw(e)
    Q = lambda x, y: (c0 + x * S2, c0 + y * S2)
    navy, cream, gold = hexc('#1c2742') + (255,), hexc('#fbe39a') + (255,), hexc('#d9b45a') + (255,)
    for k in range(8):
        a = math.radians(k * 45 - 90); tip = 67 if k % 2 == 0 else 61; bw = math.radians(13)
        pts = [Q(math.cos(a) * tip, math.sin(a) * tip), Q(math.cos(a + bw) * 48, math.sin(a + bw) * 48), Q(math.cos(a - bw) * 48, math.sin(a - bw) * 48)]
        g.polygon(pts, fill=navy); g.line(pts + [pts[0]], fill=cream, width=int(2.4 * S2), joint='curve')
    rr = lambda r: [*Q(-r, -r), *Q(r, r)]
    g.ellipse(rr(51), fill=cream); g.ellipse(rr(48), fill=navy)
    for k in range(16):
        a = math.radians(k * 22.5 + 11.25); x, y = math.cos(a) * 43, math.sin(a) * 43
        g.ellipse([*Q(x - 1.7, y - 1.7), *Q(x + 1.7, y + 1.7)], fill=gold)
    g.ellipse(rr(38.5), fill=cream); g.ellipse(rr(36.5), fill=hexc('#c9a860') + (255,)); g.ellipse(rr(34.5), fill=cream)
    g.ellipse(rr(R + 0.5), fill=hexc(disc) + (255,))
    icon(g, Q, S2)
    e = e.resize((N // S2, N // S2), Image.LANCZOS)
    im.paste(e, (int(cx - N / S2 / 2), int(cy - N / S2 / 2)), e)

def snowflake(g, Q, S2):
    c = hexc('#fbe7a6') + (255,)
    for k in range(6):
        a = math.radians(k * 60 - 90); ca, sa = math.cos(a), math.sin(a)
        g.line([Q(0, 0), Q(ca * 22, sa * 22)], fill=c, width=int(4 * S2))
        for f in (0.5, 0.78):
            bx, by = ca * 22 * f, sa * 22 * f
            for s in (-1, 1):
                b = a + s * math.radians(50); g.line([Q(bx, by), Q(bx + math.cos(b) * 7.5 * (1.2 - f), by + math.sin(b) * 7.5 * (1.2 - f))], fill=c, width=int(3 * S2))
    g.ellipse([*Q(-5, -5), *Q(5, 5)], fill=hexc('#2e6496') + (255,), outline=c, width=int(2.5 * S2))

def pyr_icon(g, Q, S2):
    c = hexc('#fbe7a6') + (255,)
    g.pieslice([*Q(-11, -21), *Q(11, 1)], 180, 360, fill=hexc('#ffc850') + (255,))
    for k in range(7):
        a = math.radians(180 + 15 + k * 25); g.line([Q(math.cos(a) * 13, -10 + math.sin(a) * 13), Q(math.cos(a) * 17, -10 + math.sin(a) * 17)], fill=hexc('#ffc850') + (255,), width=int(2 * S2))
    g.polygon([Q(-21, 15), Q(0, -8), Q(21, 15)], fill=c)
    g.polygon([Q(0, -8), Q(21, 15), Q(5, 15)], fill=hexc('#e9c27a') + (255,))
    for y in (2, 8):
        g.line([Q(-21 + (y + 8) * 21 / 23 - 21 + 21, y), Q(21 - (y + 8) * 21 / 23 + 0.5, y)], fill=hexc('#a3581c') + (255,), width=int(1.6 * S2))

emblem(1402, 232, '#2e6496', snowflake)
emblem(1850, 742, '#a3581c', pyr_icon)
im.save(OUT, quality=92)
for name, (x, y) in {'frost': (1402, 232), 'wueste': (1850, 742)}.items():
    print(name, 'lat %.3f lon %.3f' % ((0.5 - y / H) * math.pi, x / W * 2 * math.pi))
