# Bausatz „Übung“ (UE_…): Strohpuppe auf einer Feder, Runentafel, Bannkreis, Banner der sechs Schulen und Stabkübel für den Übungssaal (v2/js/uebung.js).
# Schauseite nach -y, Ursprung unten in der Mitte (Banner: an der Stange; Puppe: am Gelenk über der Feder); _T färbt das Spiel ein. Rundes entsteht aus Knete (tools/bilder/welt.py).
from stoffe import *
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bilder')); import welt as W
for f in (eiche, eiche_q, schnitz, gold, eisen, stein, samt, stofft, papier, dunkel, wappen): f()
SACK = dict(stueck=0.08, koerner=1.0, kante=('fff0c8', 0.35), kantenweite=0.02, fuge=('2a1808', 0.85), fugenweite=0.5, relief=1.0, tiefe=0.010)
stoff('sack', [(0, '8a6638'), (0.5, 'b8905a'), (1, 'dcbc88')], 7.0, streck=(1, 1, 1), **SACK); stoff('sack2', [(0, '6e4e2a'), (0.5, '96703e'), (1, 'bc9660')], 7.0, **SACK)
stoff('stroh', [(0, '8a5a1c'), (0.5, 'c8923c'), (1, 'f0cc78')], 3.0, streck=(6, 6, 0.6), stueck=0.35, kante=('fff0b8', 0.6), kantenweite=0.006, fuge=('2c1806', 0.9), relief=0.8, tiefe=0.01)
stoff('seil', [(0, '6a4a24'), (0.5, '9c7440'), (1, 'd0a868')], 8.0, stueck=0.1, kante=('fff0c8', 0.6), kantenweite=0.006, fuge=('1c0e04', 0.9), relief=1.0, tiefe=0.006)
stoff('leder', [(0, '3a1c10'), (0.5, '6a3820'), (1, '92583a')], 3.0, stueck=0.2, kante=('e0b080', 0.5), fuge=('140804', 0.8), relief=0.6, tiefe=0.01)
FL = dict(stueck=0.08, koerner=0.7, kante=('ffffff', 0.25), kantenweite=0.012, fuge=('10080c', 0.8), fugenweite=0.4, relief=0.7, tiefe=0.006)
for nm, a_, b_, c_ in (('hut', '2c1c5c', '46308c', '6e54bc'), ('fl_rot', '7c1c20', 'ac3434', 'd4584c'), ('fl_blau', '1e3668', '34589c', '5c84c8'), ('fl_creme', 'c0a478', 'e4cfa4', 'faecc8'), ('fl_gruen', '1f4c34', '36734e', '5ea274')): stoff(nm, [(0, a_), (0.5, b_), (1, c_)], 4.0, **FL)
stoff('knopf', [(0, '0c0a10'), (0.5, '1c1822'), (1, '3a3444')], 2.0, stueck=0, kante=('d8d0e8', 0.6), kantenweite=0.004, fuge=('000000', 0.6), relief=0.2, tiefe=0.002)
stoff('schiefer', [(0, '161e26'), (0.5, '1f2a34'), (1, '2c3a46')], 1.0, stueck=0.0, koerner=0.35, kante=('8aa0b4', 0.15), fuge=('06090c', 0.6), fugenweite=0.3, relief=0.18, tiefe=0.004, ader=('46586a', 0.05, 0.35, 0.5))
stoff('kreide', [(0, 'd8d4cc'), (1, 'ffffff')], 3.0, stueck=0.05, kante=('ffffff', 0.4), fuge=('8a8478', 0.5), relief=0.3, tiefe=0.004)
def kreisbild(px=1536):   # Bannkreis: zwölf Runen zwischen zwei Ringen, darin ein Sechsstern mit Halbmonden an den Spitzen
    q = Z.Blatt(px, px, 2)
    for a, b in ((0.488, 0.010), (0.468, 0.003), (0.372, 0.005), (0.360, 0.0025), (0.112, 0.006), (0.100, 0.0025)): q.kreis(0.5, 0.5, a, b)
    for i in range(12): w = tau * (i + 0.5) / 12; Z.rune(q, i * 5 + 3, 0.5 + 0.420 * math.cos(w), 0.5 + 0.420 * math.sin(w), 0.070, 0.0080, dreh=w + pi / 2); w = tau * i / 12; q.kreis(0.5 + 0.420 * math.cos(w), 0.5 + 0.420 * math.sin(w), 0.0085 if i % 3 else 0.014)
    for a0 in (0, pi): q.linie([(0.5 + 0.350 * math.cos(a0 - pi / 2 + tau * i / 3), 0.5 + 0.350 * math.sin(a0 - pi / 2 + tau * i / 3)) for i in range(3)], 0.0055, zu=True)
    for i in range(6): w = tau * (i + 0.5) / 6; q.kreis(0.5 + 0.285 * math.cos(w), 0.5 + 0.285 * math.sin(w), 0.030); q.kreis(0.5 + 0.273 * math.cos(w), 0.5 + 0.273 * math.sin(w), 0.026, None, 0)
    for k in range(16): a = tau * k / 16; l = 0.092 if k % 2 == 0 else 0.055; b_ = tau / 32; q.flaeche([(0.5 + l * math.cos(a), 0.5 + l * math.sin(a)), (0.5 + 0.026 * math.cos(a + b_), 0.5 + 0.026 * math.sin(a + b_)), (0.5, 0.5), (0.5 + 0.026 * math.cos(a - b_), 0.5 + 0.026 * math.sin(a - b_))])
    return q.feld(0.8)
stoff('bannkreis', [(0, '161026'), (0.5, '231a3a'), (1, '342850')], 1.3, stueck=0.12, kante=('a89cd8', 0.3), fuge=('04020a', 0.8), relief=0.35, tiefe=0.012, gravur=dict(bild=bild('g_bann', kreisbild()), farbe='eabf62', tiefe=-0.8, deck=0.97))
SCHARF.update(bannkreis=1.0, sack=0.9, sack2=0.9, schiefer=0.35, eiche=0.75, eiche_q=0.75, stofft=0.8, knopf=1.2, fl_rot=1.1, fl_creme=1.1)
PAL = {}
def farbton(mat): return PAL.setdefault(mat, '#%02x%02x%02x' % (40 + 23 * (len(PAL) % 9), 30 + 61 * (len(PAL) % 4), 20 + 37 * (len(PAL) % 7)))
class Ton(W.Knete):   # Knete, deren „Farbe“ ein Stoffname ist
    def ei(s, c, r, mat, **k): return super().ei(c, r, farbton(mat), **k)
    def kap(s, a, b, ra, rb, mat, **k): return super().kap(a, b, ra, rb, farbton(mat), **k)
def forme(a, K, mat, ziel=1200, fein=0.010, lage=None):   # Knete eines Stoffs vernetzen
    n = K.netz(fein=fein, ziel=ziel); b = bmesh.new(); X = [b.verts.new(tuple(p)) for p in n.P]
    for f in n.F.tolist():
        try: b.faces.new([X[e] for e in f])
        except ValueError: pass
    a.nimm(b, mat, lage)
def stern(a, L, r0, r1, d, mat, n=5):   # erhabener Stern in der x/z-Ebene
    b = bmesh.new(); R = [b.verts.new((r * math.sin(tau * i / (2 * n)), 0, r * math.cos(tau * i / (2 * n)))) for i, r in ((i, r0 if i % 2 == 0 else r1) for i in range(2 * n))]; v, h = b.verts.new((0, -d, 0)), b.verts.new((0, d, 0)); k = 2 * n; [(b.faces.new((R[i], R[(i + 1) % k], v)), b.faces.new((R[(i + 1) % k], R[i], h))) for i in range(k)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); a.nimm(b, mat, L, None, False)
def ausrichten(p, t, oben=(0, 0, 1)):   # Lage: örtliches z entlang t
    z = V(t).normalized(); x = V(oben).cross(z); x = x.normalized() if x.length > 1e-4 else V((1, 0, 0)); y = z.cross(x); m = M.Identity(4); [m.__setitem__(i, (x[i], y[i], z[i], V(p)[i])) for i in range(3)]; return m
def bueschel(a, p, t, n, lang, r0, r1, dick=0.009, r=None):   # Strohbüschel aus der Hülle heraus: p Ansatz, t Richtung
    r = r or a.r; L = ausrichten(p, t)
    for i in range(n): w = 2.39996 * i; q = math.sqrt((i + 0.5) / n); l = lang * r.uniform(0.72, 1.12); a.rohr([L @ V((r0 * q * math.cos(w), r0 * q * math.sin(w), -0.02)), L @ V(((r0 + (r1 - r0) * 0.45) * q * math.cos(w + 0.1), (r0 + (r1 - r0) * 0.45) * q * math.sin(w + 0.1), l * 0.55)), L @ V((r1 * q * math.cos(w + 0.25), r1 * q * math.sin(w + 0.25), l))], [dick, dick * 0.95, dick * 0.35], 'stroh', 4, spitz=False)
def wickel(a, p, t, r, n=3, d=0.011, oval=1.0, mat='seil'):   # Seil, n-mal um die Achse t gewickelt
    L = ausrichten(p, t)
    for i in range(n): z = (i - (n - 1) / 2) * d * 1.75; a.dreh([(r - d * 0.4, z - d), (r + d * 0.75, z - d * 0.6), (r + d, z), (r + d * 0.75, z + d * 0.6), (r - d * 0.4, z + d)], mat, 18, L, streck=oval)
def flicken(a, L, b, h, mat, stiche='kreide'):   # aufgenähter Flicken mit groben Stichen
    a.quader((b, 0.012, h), mat, L @ T(0, 0, -h / 2), fase=0.004); r = a.r
    for s_ in (-1, 1):
        for i in range(4): a.quader((0.022, 0.006, 0.006), stiche, L @ T(s_ * b / 2, -0.007, -h / 2 + h * (i + 0.5) / 4, 0, 0, r.uniform(-0.3, 0.3)), fase=0); a.quader((0.006, 0.006, 0.022), stiche, L @ T(-b / 2 + b * (i + 0.5) / 4, -0.007, s_ * h / 2 - 0.011, 0, 0, r.uniform(-0.3, 0.3)), fase=0)

# ================================================================ Übungspuppe: Ursprung am Gelenk (0,34 m über dem Boden), Schauseite -y, 1,62 m hoch
a = Bau('UE_Puppe', 11, haengt=0.34, dichte=1.25)
a.dreh([(0.030, 0.0), (0.030, 0.30)], 'eiche', 9); a.rohr([(-0.60, 0.005, 0.815), (-0.2, 0.0, 0.83), (0.2, 0.0, 0.83), (0.60, 0.005, 0.815)], [0.026, 0.028, 0.028, 0.026], 'eiche', 9, spitz=False)
K = Ton(0.05); K.ei((0, 0.0, 0.40), (0.215, 0.180, 0.235), 'sack'); K.ei((0, -0.01, 0.62), (0.185, 0.155, 0.200), 'sack'); K.ei((0, 0.0, 0.77), (0.150, 0.115, 0.100), 'sack', k=0.06); K.kap((0, 0, 0.85), (0, 0, 0.94), 0.070, 0.055, 'sack', k=0.04); K.kap((0, 0, 0.24), (0, 0, 0.16), 0.105, 0.085, 'sack', k=0.05); [K.kap((s * 0.13, 0, 0.80), (s * 0.40, 0, 0.822), 0.082, 0.062, 'sack', k=0.05) for s in (-1, 1)]; forme(a, K, 'sack', 1900, 0.012)
K = Ton(0.04); K.ei((0, -0.005, 1.085), (0.158, 0.150, 0.160), 'sack2'); K.ei((0, -0.035, 1.030), (0.120, 0.118, 0.085), 'sack2'); K.kap((0, 0, 0.96), (0, 0, 0.92), 0.066, 0.060, 'sack2'); forme(a, K, 'sack2', 900, 0.011)
wickel(a, (0, 0, 0.945), (0, 0, 1), 0.066, 3, 0.012); wickel(a, (0, 0, 0.185), (0, 0, 1), 0.098, 3, 0.013); wickel(a, (0, 0, 0.475), (0, 0, 1), 0.214, 2, 0.013, 0.85); bueschel(a, (0, 0, 0.160), (0, 0, -1), 44, 0.150, 0.080, 0.150)
for s in (-1, 1): wickel(a, (s * 0.385, 0, 0.821), (s, 0, 0.05), 0.064, 3, 0.011); bueschel(a, (s * 0.400, 0, 0.822), (s, 0, 0.02), 26, 0.165, 0.050, 0.092); a.rohr(kurve([(s * 0.135, -0.055, 0.862), (s * 0.095, -0.128, 0.775), (s * 0.02, -0.160, 0.68), (-s * 0.10, -0.158, 0.56), (-s * 0.185, -0.110, 0.48)], 3), 0.018, 'leder', 6, spitz=False, flach=0.45)
bueschel(a, (0.10, -0.10, 0.93), (0.6, -0.7, 0.35), 7, 0.075, 0.012, 0.030, 0.007); bueschel(a, (0.175, 0.045, 0.60), (1, 0.2, 0.3), 7, 0.070, 0.010, 0.030, 0.007)
Z_ = T(0, -0.176, 0.625, 0, pi / 2 - 0.02)   # Zielscheibe auf der Brust
a.dreh([(0.0, -0.030), (0.156, -0.030), (0.170, -0.008), (0.166, 0.014), (0.156, 0.026), (0.147, 0.024)], 'stroh', 26, Z_)
for r0, r1, mat, h in ((0.150, 0.114, 'fl_rot', 0.024), (0.114, 0.078, 'fl_creme', 0.026), (0.078, 0.042, 'fl_blau', 0.028), (0.042, 0.0, 'gold', 0.034)): a.dreh([(r0 + 0.001, 0.010), (r0, h), (r1, h + 0.0015)] if r1 else [(r0 + 0.001, 0.010), (r0, h - 0.003), (r0 * 0.6, h + 0.003), (0, h + 0.005)], mat, 26, Z_)
flicken(a, T(-0.108, -0.158, 0.345, -0.42, -0.10, 0.12), 0.085, 0.080, 'fl_gruen'); flicken(a, T(0.097, 0.164, 0.52, pi + 0.35, 0.02, -0.15), 0.10, 0.09, 'fl_rot'); flicken(a, T(0.117, -0.113, 1.120, 0.80, 0.0, 0.1), 0.055, 0.050, 'fl_blau')
for s, r in ((-1, 0.026), (1, 0.021)): L = T(s * 0.056, -0.146, 1.092, s * 0.34, pi / 2); a.dreh([(r, -0.004), (r, 0.006), (r * 0.80, 0.010), (r * 0.62, 0.007), (0, 0.007)], 'knopf', 14, L); [a.dreh([(0.0032, 0.006), (0.0032, 0.009), (0, 0.010)], 'kreide', 5, L @ T(x * r * 0.30, y * r * 0.30, 0)) for x in (-1, 1) for y in (-1, 1)]
M_ = [(0.082 * u, -0.150 + 0.030 * u * u - 0.004, 1.020 - 0.020 * (1 - u * u)) for u in (-1, -0.6, -0.2, 0.2, 0.6, 1)]; a.rohr(kurve(M_, 3), 0.0052, 'knopf', 5, spitz=False)
for u in (-0.85, -0.5, -0.17, 0.17, 0.5, 0.85): x, y, z = 0.082 * u, -0.156 + 0.030 * u * u, 1.020 - 0.020 * (1 - u * u); a.rohr([(x - 0.004, y, z - 0.013), (x + 0.003, y - 0.003, z), (x + 0.005, y, z + 0.013)], 0.0042, 'knopf', 4, spitz=False)
a.dreh([(0, -0.008), (0.014, -0.003), (0.012, 0.012), (0, 0.022)], 'fl_rot', 9, T(0, -0.158, 1.056, 0, pi / 2))   # rote Knopfnase
# Zauberhut: Krempe, Kegel mit Knick, Band und Stern
H_ = T(0, 0.012, 1.175, 0, 0.10, 0.06); b = bmesh.new(); N_ = 24; R = []
for k, (r, z) in enumerate(((0.140, 0.010), (0.200, -0.004), (0.262, 0.004), (0.268, 0.012), (0.200, 0.008), (0.140, 0.026))): R.append([b.verts.new((r * math.cos(tau * i / N_), r * math.sin(tau * i / N_), z + (0.026 * math.sin(tau * i / N_ * 3 + 0.6) * max(0, (r - 0.15) / 0.12)))) for i in range(N_)])
for A, B in zip(R, R[1:]): [b.faces.new((A[(i + 1) % N_], A[i], B[i], B[(i + 1) % N_])) for i in range(N_)]
bmesh.ops.recalc_face_normals(b, faces=b.faces); a.nimm(b, 'hut', H_)
a.rohr([H_ @ p for p in kurve([(0, 0, 0.0), (0, 0, 0.10), (0.010, 0.0, 0.20), (0.048, 0.006, 0.300), (0.125, 0.010, 0.345), (0.185, 0.008, 0.318)], 3)], [0.150, 0.128, 0.098, 0.068, 0.042, 0.012], 'hut', 16, spitz=False, rau=0.006)
a.dreh([(0.146, 0.012), (0.152, 0.018), (0.147, 0.058), (0.138, 0.060)], 'fl_rot', 24, H_); stern(a, H_ @ T(0.0, -0.152, 0.036), 0.040, 0.017, 0.012, 'gold'); a.dreh([(0, -0.016), (0.013, -0.009), (0.016, 0), (0.013, 0.009), (0, 0.016)], 'gold', 8, H_ @ T(0.196, 0.008, 0.300)); stern(a, H_ @ T(0.022, -0.103, 0.165, 0, -0.18), 0.020, 0.009, 0.006, 'gold')

# ================================================================ Fuß: Eichenscheibe auf vier Messingrollen, Spiralfeder, Teller. Oben (0,34) sitzt die Puppe
a = Bau('UE_Puppenfuss', 12); a.dreh([(0.0, 0.060), (0.335, 0.060), (0.350, 0.072), (0.350, 0.108), (0.335, 0.122), (0.150, 0.126), (0.0, 0.126)], 'eiche_q', 28); a.dreh([(0.350, 0.078), (0.358, 0.084), (0.358, 0.098), (0.350, 0.104)], 'gold', 28); a.dreh([(0.150, 0.126), (0.158, 0.134), (0.142, 0.144), (0.120, 0.146), (0.0, 0.146)], 'gold', 20)
for i in range(4): w = tau * (i + 0.5) / 4; L = T(0.255 * math.cos(w), 0.255 * math.sin(w), 0.032, w + 0.5); a.dreh([(0, -0.016), (0.024, -0.016), (0.031, -0.010), (0.031, 0.010), (0.024, 0.016), (0, 0.016)], 'gold', 12, L @ T(0, 0, 0, 0, pi / 2)); [a.quader((0.018, 0.005, 0.052), 'eisen', L @ T(0, s * 0.021, -0.006), fase=0.002) for s in (-1, 1)]
for i in range(8): w = tau * i / 8; a.dreh([(0.011, 0), (0.009, 0.006), (0, 0.008)], 'gold', 7, T(0.290 * math.cos(w), 0.290 * math.sin(w), 0.122))
a.rohr([(0.066 * math.cos(w), 0.066 * math.sin(w), 0.150 + 0.165 * w / (tau * 4.5)) for w in (tau * i / 12 for i in range(55))], 0.0105, 'eisen', 6, spitz=False); a.dreh([(0.0, 0.312), (0.080, 0.312), (0.086, 0.320), (0.080, 0.332), (0.040, 0.338), (0.036, 0.372), (0.0, 0.372)], 'gold', 16)

# ================================================================ Runentafel: Schiefer 3,0 × 1,26 m im geschnitzten Rahmen, Rückseite an der Wand (y = 0), Ablage mit Kreide
a = Bau('UE_Tafel', 13, haengt=1.9); BB, HH = 3.0, 1.26; a.tafel(BB + 0.04, HH + 0.04, 'schiefer', T(0, -0.040, 0.11), teil=3); P = [(-BB / 2, 0.13), (BB / 2, 0.13), (BB / 2, 0.13 + HH), (-BB / 2, 0.13 + HH)]
a.leiste(P[::-1], [(0, 0.0), (0, -0.056), (0.022, -0.078), (0.052, -0.066), (0.086, -0.072), (0.112, -0.050), (0.112, 0.0)], 'eiche', zu_=True, glatt=False); a.leiste(P[::-1], [(-0.004, -0.030), (-0.004, -0.064), (0.012, -0.068), (0.016, -0.050)], 'gold', zu_=True, glatt=False)
for sx in (-1, 1):
    for z in (0.13 - 0.05, 0.13 + HH + 0.05): a.dreh([(0.078, 0), (0.084, 0.012), (0.070, 0.024), (0.0, 0.026)], 'eiche_q', 18, T(sx * (BB / 2 + 0.05), -0.064, z, 0, pi / 2)); stern(a, T(sx * (BB / 2 + 0.05), -0.090, z), 0.058, 0.025, 0.018, 'gold')
    volute(a, sx * 0.30, -0.055, 0.13 + HH + 0.165, 0.080, sx, 'gold', 0.020); a.rohr(kurve([(sx * 0.15, -0.055, 0.13 + HH + 0.13), (sx * 0.24, -0.06, 0.13 + HH + 0.20), (sx * 0.48, -0.058, 0.13 + HH + 0.12), (sx * 0.86, -0.055, 0.13 + HH + 0.115)], 5), [0.022, 0.026, 0.020, 0.008], 'eiche_q', 6)
a.dreh([(0.0, 0), (0.150, 0.0), (0.160, 0.016), (0.140, 0.034), (0.122, 0.036)], 'eiche', 26, T(0, -0.030, 0.13 + HH + 0.145, 0, pi / 2)); a.dreh([(0.122, 0.030), (0.0, 0.034)], 'wappen', 26, T(0, -0.030, 0.13 + HH + 0.145, 0, pi / 2)); a.dreh([(0.118, 0.034), (0.126, 0.042), (0.134, 0.034)], 'gold', 26, T(0, -0.030, 0.13 + HH + 0.145, 0, pi / 2)); stern(a, T(0, -0.070, 0.13 + HH + 0.145), 0.092, 0.040, 0.024, 'gold', 6)
a.quader((BB * 0.62, 0.110, 0.022), 'eiche_q', T(0, -0.118, 0.020), fase=0.006); a.quader((BB * 0.62, 0.012, 0.034), 'eiche', T(0, -0.170, 0.024), fase=0.004); [a.quader((0.040, 0.085, 0.060), 'eiche', T(x, -0.108, -0.035), fase=0.012) for x in (-0.78, 0, 0.78)]
for x, mat, w in ((-0.66, 'kreide', 0.1), (-0.52, 'kreide', -0.2), (-0.38, 'gold', 0.05), (0.18, 'fl_blau', 0.15), (0.31, 'fl_rot', -0.12)): a.dreh([(0.0, -0.045), (0.0095, -0.045), (0.0085, 0.043), (0, 0.045)], mat, 8, T(x, -0.112, 0.052, w, 0, pi / 2))
a.quader((0.150, 0.066, 0.026), 'eiche_q', T(0.62, -0.114, 0.066, 0.08), fase=0.006); a.quader((0.146, 0.062, 0.026), 'fl_creme', T(0.62, -0.114, 0.042, 0.08), fase=0.006)

# ================================================================ Bannkreis: Einlage im Boden, Halbmesser 1,45 m, schaut 1,2 cm heraus
a = Bau('UE_Bannkreis', 14, dichte=1.0); a.ring(0.0, 1.42, 'bannkreis', 60, uv=1.45, z=0.012); a.dreh([(1.405, 0.012), (1.412, 0.020), (1.445, 0.020), (1.462, 0.0)], 'gold', 60)

# ================================================================ Banner der Schulen: Tuch 0,70 × 1,55 m an goldener Stange, Zeichen einzeln davor
def welle(x, z): return -0.030 - 0.020 * math.sin(x * 13.0 + z * 1.1) * min(1, -z / 0.35 + 0.15) - 0.012 * math.sin(x * 5 - z * 3)
def tiefe(x): return -1.50 + 0.17 * abs(x) / 0.35 - (0.0 if abs(x) > 0.02 else 0.0) - 0.0
def tuchnetz(a, mat, x0, x1, oben, unten, nx, nz, vor=0.0, doppelt=True):
    b = bmesh.new(); X = [[b.verts.new((x, welle(x, z) - vor, z)) for x in (x0 + (x1 - x0) * i / nx for i in range(nx + 1)) for z in (oben(x) + (unten(x) - oben(x)) * j / nz,)] for j in range(nz + 1)]
    for j in range(nz): [b.faces.new((X[j + 1][i], X[j + 1][i + 1], X[j][i + 1], X[j][i])) for i in range(nx)]
    a.nimm(b, mat)
    if doppelt: b = bmesh.new(); X = [[b.verts.new((x, welle(x, z) - vor + 0.008, z)) for x in (x0 + (x1 - x0) * i / nx for i in range(nx + 1)) for z in (oben(x) + (unten(x) - oben(x)) * j / nz,)] for j in range(nz + 1)]; [b.faces.new((X[j][i], X[j][i + 1], X[j + 1][i + 1], X[j + 1][i])) for j in range(nz) for i in range(nx)]; a.nimm(b, mat)
a = Bau('UE_Banner_T', 15, haengt=2.0); tuchnetz(a, 'stofft', -0.345, 0.345, lambda x: -0.02, tiefe, 14, 12)
a = Bau('UE_Banner', 16, haengt=2.0); a.rohr([(-0.42, -0.034, 0.0), (0.42, -0.034, 0.0)], 0.0165, 'eiche', 9, spitz=False); [a.dreh([(0.014, -0.02), (0.022, -0.012), (0.018, 0.0), (0.030, 0.018), (0.028, 0.036), (0.0, 0.052)], 'gold', 10, T(s * 0.42, -0.034, 0, 0, 0, s * pi / 2)) for s in (-1, 1)]; [a.quader((0.030, 0.062, 0.016), 'eisen', T(s * 0.30, -0.012, 0.010), fase=0.003) for s in (-1, 1)]; [a.dreh([(0.0195, -0.012), (0.024, 0), (0.0195, 0.012)], 'samt', 10, T(x, -0.034, 0, 0, 0, pi / 2)) for x in (-0.24, -0.08, 0.08, 0.24)]
for s in (-1, 1): x0, x1 = (0.300, 0.326) if s > 0 else (-0.326, -0.300); tuchnetz(a, 'gold', x0, x1, lambda x: -0.05, lambda x: tiefe(x) + 0.035, 1, 12, 0.007, False)
for s in (-1, 1): P = [(s * x, welle(s * x, tiefe(x) + 0.03) - 0.007, tiefe(x) + 0.03) for x in (0.0, 0.08, 0.16, 0.24, 0.313)]; b = bmesh.new(); A = [b.verts.new(p) for p in P]; B = [b.verts.new((p[0], p[1], p[2] + 0.030)) for p in P]; [b.faces.new((A[i], A[i + 1], B[i + 1], B[i]) if s > 0 else (B[i], B[i + 1], A[i + 1], A[i])) for i in range(4)]; a.nimm(b, 'gold')
r_ = random.Random(4)
for i in range(23): x = -0.335 + 0.67 * i / 22; z = tiefe(x); a.rohr([(x, welle(x, z) - 0.002, z + 0.012), (x + r_.uniform(-0.004, 0.004), welle(x, z) - 0.004, z - 0.030), (x + r_.uniform(-0.008, 0.008), welle(x, z) - 0.002, z - 0.062 - r_.uniform(0, 0.010))], [0.0065, 0.0090, 0.0060], 'gold', 5, spitz=False)
a.dreh([(0, -0.026), (0.020, -0.014), (0.024, 0.004), (0.012, 0.020), (0, 0.024)], 'gold', 9, T(0, welle(0, tiefe(0)) - 0.004, tiefe(0) - 0.074))

def zeichen_(n, saat, teile, fase=0.006):   # Zeichen einer Schule: Umrisse in x/z, 0,34 m groß, Mitte im Ursprung, erhaben nach vorn
    a = Bau('UE_Zeichen_' + n, saat, haengt=2.0)
    for U, d, mat in teile: fl_ = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(U, U[1:] + U[:1])); a.platte(U if fl_ > 0 else U[::-1], 0.0, d, mat, T(0, 0, 0, 0, pi / 2), fase=min(fase, d * 0.45))
    return a
def kreis_(r, x=0, z=0, n=24, a0=0, a1=tau): return [(x + r * math.cos(a0 + (a1 - a0) * i / n), z + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n if abs(a1 - a0 - tau) < 1e-6 else n + 1)]
def glatt(P, n=4): k = len(P); return [tuple((0.5 * (2 * V((*P[i], 0)) + (V((*P[(i + 1) % k], 0)) - V((*P[i - 1], 0))) * t + (2 * V((*P[i - 1], 0)) - 5 * V((*P[i], 0)) + 4 * V((*P[(i + 1) % k], 0)) - V((*P[(i + 2) % k], 0))) * t * t + (3 * V((*P[i], 0)) - V((*P[i - 1], 0)) - 3 * V((*P[(i + 1) % k], 0)) + V((*P[(i + 2) % k], 0))) * t ** 3))[:2]) for i in range(k) for t in (j / n for j in range(n))]
zeichen_('feuer', 21, [(glatt([(0.0, -0.165), (0.080, -0.138), (0.120, -0.060), (0.108, 0.020), (0.078, 0.085), (0.058, 0.040), (0.030, 0.105), (-0.020, 0.170), (-0.030, 0.090), (-0.082, 0.030), (-0.118, -0.055), (-0.080, -0.138)], 5), 0.018, 'gold'), (glatt([(0.0, -0.142), (0.046, -0.120), (0.056, -0.066), (0.030, -0.010), (0.002, 0.050), (-0.022, -0.010), (-0.056, -0.066), (-0.046, -0.120)], 5), 0.027, 'fl_rot')])
def strahl(w, l, b=0.013): c, s = math.cos(w), math.sin(w); return [(x * c - z * s, x * s + z * c) for x, z in ((-b, 0), (b, 0), (b, l - b), (0, l), (-b, l - b))]
def haken(w, l, r, b=0.010): c, s = math.cos(w), math.sin(w); return [[(x * c - z * s, x * s + z * c) for x, z in ((0, r), (0, r + b * 2.2), (q * l, r + l * 0.75 + b * 1.6), (q * l * 1.1, r + l * 0.75))][::q] for q in (-1, 1)]
zeichen_('eis', 22, [(strahl(tau * i / 6, 0.165), 0.018, 'gold') for i in range(6)] + [(h, 0.015, 'gold') for i in range(6) for h in haken(tau * i / 6, 0.050, 0.075)] + [(kreis_(0.030, n=6), 0.026, 'fl_blau')])
zeichen_('sturm', 23, [([(0.020, 0.170), (-0.095, -0.010), (-0.018, -0.002), (-0.052, -0.172), (0.098, 0.040), (0.016, 0.030), (0.082, 0.170)], 0.020, 'gold')])
zeichen_('natur', 24, [(glatt([(0.0, -0.110), (0.080, -0.060), (0.105, 0.030), (0.060, 0.115), (0.0, 0.170), (-0.060, 0.115), (-0.105, 0.030), (-0.080, -0.060)]), 0.016, 'gold'), ([(-0.007, -0.170), (0.007, -0.170), (0.006, 0.120), (-0.006, 0.120)], 0.026, 'fl_gruen')] + [([(0, z), (0, z + 0.013), (q * 0.062, z + 0.054), (q * 0.066, z + 0.046)][::q], 0.024, 'fl_gruen') for z in (-0.075, -0.025, 0.025) for q in (-1, 1)])
zeichen_('schatten', 25, [([(0.150 * math.cos(w), 0.150 * math.sin(w)) for w in (0.75 + (tau - 1.5) * i / 30 for i in range(31))] + [(0.052 + 0.118 * math.cos(w), 0.118 * math.sin(w)) for w in (tau - 1.02 - (tau - 2.04) * i / 26 for i in range(27))], 0.018, 'gold'), ([(0.066 + r * math.sin(tau * i / 10), r * math.cos(tau * i / 10)) for i, r in ((i, 0.052 if i % 2 == 0 else 0.021) for i in range(10))], 0.022, 'gold')], 0.0022)
zeichen_('arkan', 26, [([(r * math.sin(tau * i / 16), r * math.cos(tau * i / 16)) for i, r in ((i, 0.170 if i % 4 == 0 else 0.112 if i % 2 == 0 else 0.052) for i in range(16))], 0.018, 'gold'), (kreis_(0.032, n=16), 0.032, 'fl_blau')])

# ================================================================ Kübel mit Übungsstäben
a = Bau('UE_Stabkuebel', 30); a.dreh([(0.0, 0.02), (0.125, 0.0), (0.140, 0.012), (0.158, 0.20), (0.168, 0.40), (0.158, 0.41), (0.146, 0.40), (0.126, 0.06), (0.0, 0.05)], 'eiche', 16, kante=lambda i: 1.0 if i % 2 else 0.985); [a.dreh([(r - 0.004, z - 0.016), (r + 0.004, z - 0.012), (r + 0.004, z + 0.012), (r - 0.004, z + 0.016)], 'gold', 24) for z, r in ((0.075, 0.150), (0.335, 0.1665))]
for i, (w, k, l, m1, m2) in enumerate(((0.2, 0.16, 0.74, 'eiche_q', 'fl_rot'), (1.1, 0.20, 0.66, 'dunkel', 'gold'), (2.0, 0.13, 0.80, 'leder', 'fl_blau'), (2.9, 0.22, 0.62, 'eiche', 'fl_gruen'), (3.9, 0.15, 0.77, 'fl_creme', 'gold'), (4.8, 0.21, 0.68, 'eiche_q', 'fl_blau'), (5.6, 0.18, 0.72, 'dunkel', 'fl_rot'))): p = V((0.050 * math.cos(w), 0.050 * math.sin(w), 0.055)); t = V((k * math.cos(w), k * math.sin(w), 1)).normalized(); L = ausrichten(p, t); a.dreh([(0.0, 0), (0.009, 0.01), (0.011, l * 0.55), (0.015, l * 0.70), (0.012, l * 0.74), (0.017, l * 0.86), (0.013, l * 0.93), (0.0, l * 0.94)], m1, 7, L); a.kristall(0.016, 0.055, m2, L @ T(0, 0, l * 0.92), 6, spitze=0.4) if i % 2 else a.dreh([(0, 0), (0.017, 0.010), (0.021, 0.024), (0.015, 0.038), (0, 0.044)], m2, 8, L @ T(0, 0, l * 0.92))
def probe_():
    def szene():
        for i, n in enumerate(('feuer', 'eis', 'sturm', 'natur', 'schatten', 'arkan')): x = (-3.4, -2.55, -1.95 - 9, 9, 2.55, 3.4)[i] if i not in (2, 3) else (-3.4, 3.4)[i - 2]; z = 2.9 if i not in (2, 3) else 1.2; stelle('UE_Banner_T', x, 0, z); stelle('UE_Banner', x, 0, z); stelle('UE_Zeichen_' + n, x, -0.062, z - 0.72)
        stelle('UE_Tafel', 0, 0, 1.25)
        for x in (-1.6, 0, 1.6): stelle('UE_Puppenfuss', x, -2.0, 0); stelle('UE_Puppe', x, -2.0, 0.34)
        stelle('UE_Bannkreis', 0, -5.2, 0); stelle('UE_Stabkuebel', 2.4, -3.0, 0)
    probe('ue_probe.jpg', szene, (0.6, -8.2, 2.2), (0, 0, 1.3), 1400, 900, 24, 26)
if __name__ == '__main__': fertig('UE', 'ue', 2048, probe_=probe_)
