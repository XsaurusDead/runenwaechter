# Bausatz „Zimmerpflanzen“ (ZP_…): Rosenbäumchen, Leuchtfarn und Monstera im Topf, für MO_Pflanze_8, _6 und _7 im ganzen Schloss.
#   python3 zimmer.py schau|zahl|probe|back   MOBIL=1 = Fassung für die Brille   ZIEL=Ordner
# Stoffe und Formen stammen aus fund.py und fund2.py (deren Teil vor dem ersten Baustein). Ursprung: Boden unter der Topfmitte; Zweige, Wedel und Blätter haben ihren Ursprung am Ansatz. Im Spiel setzt v2/js/schlossfund.js sie zusammen.
import os, sys
_hier = os.path.dirname(os.path.abspath(__file__)); _lies = lambda n, bis: open(os.path.join(_hier, n), encoding='utf8').read().split(bis)[0]
exec(_lies('fund.py', "fein.stufe(1.0, 0.62); a = ANFANG('Harfe'")); exec(_lies('fund2.py', '# ====='))
ANFANG = lambda n, saat, **k: Bau('ZP_' + n, saat, **k); fein.stufe, tauQ = _st0, _tq   # von den Pflanzen stehen viele herum: auf der Brille die übliche, gröbere Teilung

# ---- Bilder
def wedelbild(L, n=128): y, x = np.mgrid[0:n, 0:n] / n; v, s = 1 - y, np.abs(x - 0.5) * 2; F = rampe_(L, np.clip(0.30 + 0.45 * v + 0.12 * (rausch2(n, n, 8, 8, 3) - 0.5) - 0.15 * s, 0, 1)); m = np.clip(1 - s * 9, 0, 1); return leg_(F, 0.7 * m, 'd8f0a0'), 0.5 * m
def monsterabild(L, n=256):   # Adern laufen von der Mittelrippe schräg nach vorn in die Lappen
    y, x = np.mgrid[0:n, 0:n] / n; v, s = 1 - y, np.abs(x - 0.5) * 2; t = v * 7.5 - s * 1.2; ad = np.clip(1 - np.abs((t % 1) - 0.5) * 11, 0, 1) * (s < 0.95); mi = np.clip(1 - s * 16, 0, 1); w = 0.5 - 0.5 * np.cos(t * tau); F = rampe_(L, np.clip(0.28 + 0.30 * v + 0.28 * w * (0.4 + 0.6 * s) + 0.12 * (rausch2(n, n, 6, 6, 3) - 0.5), 0, 1)); F = leg_(F, 0.55 * ad, 'b8e088'); return leg_(F, 0.9 * mi, 'd8f4a8'), 0.7 * w + 0.4 * mi
bildstoff('wedel', wedelbild([(0, '0c4430'), (0.4, '1c7848'), (0.75, '50b064'), (1, 'a8e48c')]), 0.6, kante=('f0ffc8', 0.3), kantenweite=0.004, fuge=('04200c', 0.7), fugenweite=0.10, relief=0.4)
bildstoff('monst', monsterabild([(0, '0c3c24'), (0.4, '1c7038'), (0.75, '48a448'), (1, '98d868')]), 0.6, kante=('e8ffb8', 0.35), kantenweite=0.005, fuge=('04200c', 0.7), fugenweite=0.10, relief=0.6)
bildstoff('rosenbl', alraunblatt([(0, '0c4838'), (0.4, '1c7858'), (0.75, '48a878'), (1, '98dcac')]), 0.6, kante=('f0ffd8', 0.35), kantenweite=0.004, fuge=('04200c', 0.75), fugenweite=0.08, relief=0.6)
stoff('stamm_r', [(0, '4c2814'), (0.4, '8c5430'), (0.8, 'c08858'), (1, 'e8c090')], 3.0, streck=(1, 1, 0.25), stueck=0.06, kante=('ffe8c0', 0.45), kantenweite=0.008, fuge=('200c04', 0.85), fugenweite=0.10, relief=1.0, tiefe=0.008)
stoff('leucht', [(0, 'f8b050'), (0.5, 'ffd890'), (1, 'fff4d8')], 2.0, relief=0.2, kante=('ffffff', 0), fuge=('d07820', 0.35), fugenweite=0.03, glut=('d88030', 'ffd488'))
SCHARF.update(wedel=0.8, monst=1.0, rosenbl=0.8, stamm_r=1.2, leucht=0.8)

# ---- Topf mit Untersetzer: so breit und hoch wie der alte (Halbmesser 0,18 m, Rand auf 0,33 m)
def topf(a, m_, zier):
    r, h = .160, .320; a.dreh([(0, .0), (r * 1.04, .0), (r * 1.11, .010), (r * 1.13, .024), (r * 1.07, .026), (r * 1.00, .015), (0, .012)], m_, tauQ(56, 24))
    a.dreh([(r * .66, .012), (r * .72, .018), (r * .70, .030), (r * .80, h * .30), (r * .93, h * .62), (r * .96, h * .80)], m_, tauQ(56, 24), kante=(lambda w: 1 + .010 * math.cos(24 * w)) if PC else None); a.dreh([(r * .96, h * .79), (r * 1.05, h * .82), (r * 1.09, h * .87), (r * 1.09, h * .97), (r * 1.05, h * 1.01), (r * .97, h * 1.01), (r * .93, h * .97), (r * .90, h * .86)], m_, tauQ(56, 24))
    a.dreh([(r * .955, h * .745), (r * .988, h * .758), (r * .988, h * .775), (r * .965, h * .790)], 'gold', tauQ(56, 24)); a.dreh([(r * .735, h * .20), (r * .780, h * .213), (r * .800, h * .235), (r * .778, h * .250)], 'gold', tauQ(56, 24))
    n = tauQ(12, 8)
    for k in range(n):
        q = T(0, 0, h * .495, tau * k / n) @ T(0, -r * .893, 0, 0, -.20)
        if zier == 'stern': sternchen(a, q, .025 if k % 2 == 0 else .014, .007, 'gold', 5)
        elif zier == 'mond': mondsichel(a, q @ T(0, .002, 0, 0, 0, .4), .024, .007, 'gold', False) if k % 2 == 0 else sternchen(a, q, .013, .006, 'gold', 4)
        else: sternchen(a, q, .025, .007, 'gold', 7) if k % 2 == 0 else sternchen(a, q, .013, .006, 'gold', 4)
    flaeche(a, lambda u, v: ((1 - v) * r * .92 * math.cos(tau * u), (1 - v) * r * .92 * math.sin(tau * u), h * .905 + .020 * (1 - (1 - v) ** 2) + .007 * noise.noise(V((8 * (1 - v) * math.cos(tau * u), 8 * (1 - v) * math.sin(tau * u), 2)))), fein.genau(tauQ(32, 14)), fein.genau(tauQ(8, 3)), 'erde', None, .5, ringu=True)
    for k in range(tauQ(22, 8)): w = k * 2.4; q = r * (.42 + .44 * ((k * .618) % 1)); stueck(a, lambda: kugel(a, a.r.uniform(.008, .015), ('gfels_w', 'gmoos', 'gfels')[k % 3], T(q * math.cos(w), q * math.sin(w), h * .925, k * 1.3), tauQ(9, 6), (1.2, 1, .7), tauQ(6, 4)))

# ================================================================ Rosenbäumchen: gedrehter Stamm, fünf Kronen
KRO = [(0, 1.15, 0, 'gross', .3), (.115, 1.00, .045, 'klein', 1.0), (-.115, .90, .055, 'klein', 2.6), (.015, 1.045, -.110, 'klein', 4.1), (.03, 1.09, .105, 'klein', 5.2)]   # x, y, z im Spiel, Größe, Drehung
fein.stufe(1.0, .62); a = ANFANG('Rosenbaum', 1, winkel=46); topf(a, 'gl_b', 'stern')
ST = kurve([(.0, 0, .27), (.016, .006, .42), (-.022, -.006, .60), (.020, .004, .80), (.004, -.004, .98), (0, 0, 1.16)], tauQ(8, 4))
for q in range(3):   # drei Triebe winden sich umeinander
    P = [p + V((math.cos(w := tau * (q / 3 + t * 1.9)), math.sin(w), 0)) * (.020 - .008 * t) for t, p in ((i / (len(ST) - 1), p) for i, p in enumerate(ST))]; a.rohr(P, [.026, .021, .019, .017, .014, .009], 'stamm_r', tauQ(14, 7), spitz=False)
for q in range(tauQ(7, 5)): w = tau * q / tauQ(7, 5); a.rohr(kurve([(.016 * math.cos(w), .016 * math.sin(w), .350), (.046 * math.cos(w), .046 * math.sin(w), .318), (.092 * math.cos(w + .25), .092 * math.sin(w + .25), .288)], tauQ(4, 2)), [.018, .012, .005], 'stamm_r', tauQ(9, 5))
for x, y, z, _, w in KRO[1:]: a.rohr(kurve([(x * .10, -z * .10, y - .19), (x * .55, -z * .55, y - .09), (x, -z, y + .02)], tauQ(5, 3)), [.014, .011, .007], 'stamm_r', tauQ(10, 6))
def krone(name, saat, R, n, nb):   # Laubkugel: Blätter in Schalen um einen dunklen Kern, dazu Blüten und Knospen
    fein.stufe(1.0, .70); a = ANFANG(name, saat, beidseitig=True, haengt=2.0, weit=.12); m = V((0, 0, R * .66)); kugel(a, R * .52, 'gmoos', T(*m), tauQ(18, 9), (1, 1, .9), tauQ(10, 6))
    for i in range(n):
        h = 1 - 2 * (i + .5) / n; w = i * 2.39996; d = V((math.sqrt(1 - h * h) * math.cos(w), math.sqrt(1 - h * h) * math.sin(w), h)); p = m + d * R * (.46 + .22 * ((i * .618) % 1)); q = (d + V((a.r.uniform(-.6, .6), a.r.uniform(-.6, .6), .25 + a.r.uniform(-.2, .3)))).normalized(); laub_(a, p, q, R * a.r.uniform(.44, .58), R * tauQ(.40, .52), 'rosenbl', .30, tauQ(6, 3), tauQ(4, 2), .22, .03)
    for i in range(nb):
        h = .92 - 1.35 * (i + .3) / nb; w = i * 2.39996 + 1.1; d = V((math.sqrt(1 - h * h) * math.cos(w), math.sqrt(1 - h * h) * math.sin(w), h)); a.rohr([m + d * R * .5, m + d * R * .84], .0022, 'stengel', tauQ(5, 3)); bluete_(a, m + d * R * .84, d + V((0, 0, .2)), R * (.30, .26, .23)[i % 3], ('bt_v', 'bt_p')[i % 4 == 3], tauQ(8, 6), tauQ(3, 2))
krone('Krone_gross', 2, .185, tauQ(120, 54), tauQ(9, 6)); krone('Krone_klein', 3, .150, tauQ(92, 42), tauQ(7, 5))

# ================================================================ Leuchtfarn: gefiederte Wedel und Laternenblüten
fein.stufe(1.0, .62); a = ANFANG('Farntopf', 10, winkel=46); topf(a, 'gl_v', 'mond')
for i in range(tauQ(9, 5)): w = i * 2.4; R_ = .035 + .02 * (i % 3); a.rohr(kurve([(R_ * .4 * math.cos(w), R_ * .4 * math.sin(w), .290), (R_ * math.cos(w), R_ * math.sin(w), .345), (R_ * 1.5 * math.cos(w), R_ * 1.5 * math.sin(w), .375 + .02 * (i % 2))], tauQ(4, 2)), [.008, .007, .010], 'wedel', tauQ(8, 5))   # Farnkrone
def wedel(name, saat, l, paare, hoch_, breit):   # Wedel nach +x: Rippe im Bogen, Fiederblättchen links und rechts
    fein.stufe(1.0, .75); a = ANFANG(name, saat, beidseitig=True, haengt=2.0, weit=.12); P = kurve([(0, 0, 0), (l * .22, 0, hoch_ * .72), (l * .55, 0, hoch_), (l * .85, 0, hoch_ * .72), (l, 0, hoch_ * .34)], tauQ(10, 5)); a.rohr(P, [.0050, .0044, .0036, .0026, .0014], 'stengel', tauQ(7, 4))
    for k in range(paare):
        t = .14 + .85 * k / (paare - 1); i = t * (len(P) - 1); j = min(len(P) - 2, int(i)); p = P[j].lerp(P[j + 1], i - j); d = (P[j + 1] - P[j]).normalized(); b = breit * math.sin(pi * min(1, .16 + .80 * t ** .9)) ** .8 * (1 if k % 2 else .96)
        for s in (-1, 1): laub_(a, p, d * (.42 + .5 * t) + V((0, s, .10)), b, b * tauQ(.30, .40), 'wedel', .26, tauQ(5, 2), 2, .26, 0, V((0, 0, 1)))
    laub_(a, P[-2], P[-1] - P[-2], breit * .40, breit * .15, 'wedel', .3, tauQ(4, 2), 2, .2)
wedel('Wedel_1', 11, .44, tauQ(20, 13), .215, .125); wedel('Wedel_2', 12, .40, tauQ(18, 12), .120, .115)
fein.stufe(1.0, .75); a = ANFANG('Leuchtbluete', 13, beidseitig=True, haengt=2.0, weit=.12)   # Stiel im Bogen, am Ende eine hängende Laterne aus Blütenblättern
BO = kurve([(0, 0, 0), (.055, 0, .24), (.135, 0, .43), (.215, 0, .490), (.262, 0, .462), (.275, 0, .425)], tauQ(8, 4)); a.rohr(BO, [.0050, .0044, .0036, .0030, .0026, .0024], 'stengel', tauQ(8, 5)); LA = T(.275, 0, .425)
kugel(a, .0165, 'leucht', LA @ T(0, 0, -.040), tauQ(18, 10), (1, 1, 1.45), tauQ(12, 7)); a.dreh([(.0, .006), (.010, .002), (.014, -.008), (.010, -.010), (0, -.006)][::-1], 'wedel', tauQ(16, 8), LA)
for ring, (n, r, l, m_) in enumerate(((5, .017, .072, 'leucht'), (5, .013, .038, 'wedel'))):
    for k in range(n):
        w = tau * (k + .5 * ring) / n
        def BL(u, v, w=w, r=r, l=l, ring=ring): s = 2 * u - 1; b = (.0155 if ring == 0 else .0085) * math.sin(pi * min(1, .10 + .90 * v ** .85)) ** .8; o = .006 + r * math.sin(min(1, v * 1.25) * pi * .55) + (.012 * max(0, v - .72) ** 1.2 * 6 if ring == 0 else .010 * v); q = V((math.cos(w), math.sin(w), 0)); t = V((-math.sin(w), math.cos(w), 0)); return q * (o - s * s * b * .55) + t * (s * b) + V((0, 0, .001 - v * l))
        flaeche(a, BL, fein.genau(tauQ(6, 3)), fein.genau(tauQ(9, 4)), m_, LA, .5, uv=lambda u, v: (u, .02 + .96 * v))

# ================================================================ Monstera: große geschlitzte Blätter
fein.stufe(1.0, .62); a = ANFANG('Monstertopf', 20, winkel=46); topf(a, 'gl_t', 'blatt')
for i in range(tauQ(5, 3)): w = i * 2.4 + .4; a.rohr(kurve([(.012 * math.cos(w), .012 * math.sin(w), .285), (.030 * math.cos(w), .030 * math.sin(w), .345), (.034 * math.cos(w + .3), .034 * math.sin(w + .3), .395)], tauQ(4, 2)), [.013, .011, .006], 'stengel', tauQ(10, 6))
def monstera(name, saat, l, b, stiel, steil, lappen):   # Blatt an langem Stiel nach +x
    fein.stufe(1.0, .85); a = ANFANG(name, saat, beidseitig=True, haengt=2.0, weit=.12); S_ = kurve([(0, 0, 0), (stiel * .20, 0, steil * .55), (stiel * .60, 0, steil * .96), (stiel, 0, steil)], tauQ(7, 4)); a.rohr(S_, [.0085, .0068, .0056, .0048], 'stengel', tauQ(10, 6)); p0 = S_[-1]
    def F(u, v):
        s = 2 * u - 1; k = abs(s); v_ = v; form = math.sin(pi * min(1, .10 + .90 * v ** .74)) ** .62; t = v * lappen; spalt = max(0.0, 1 - abs((t % 1) - .5) * 2 / .36) if .5 < t < lappen - .35 else 0.0; br = b * .5 * form * (1 - .66 * spalt ** .8)
        x = l * (v - .10) + .16 * l * k ** 1.5 * form * (1 - .4 * v) - (.17 * l * k * max(0, 1 - v * 3.2)); z = .13 * b * k ** 1.3 * form - .40 * l * v * v - .05 * b * k * k * k + .010 * math.sin(v * 9 + s * 2) * k; return p0 + V((x * .94, s * br, z))
    flaeche(a, F, fein.genau(tauQ(10, 6)), fein.genau(tauQ(lappen * 12, lappen * 5)), 'monst', None, .5, uv=lambda u, v: (u, .01 + .98 * v)); a.rohr([p0 + V((l * (v - .10) * .94, 0, -.40 * l * v * v - .0025)) for v in (0, .2, .4, .6, .8, .96)], [.0048, .0040, .0034, .0026, .0018, .0008], 'stengel', tauQ(7, 4))
monstera('Blatt_1', 21, .270, .285, .150, .245, 6); monstera('Blatt_2', 22, .225, .225, .205, .135, 5)

# ---- Aufstellung für Probebilder (Ort im Spiel x, y, z, Drehung, Größe), wie in v2/js/schlossfund.js
WE = [(i * 2.39996, 1 if i % 5 < 3 else 2, 1.0 - .012 * i) for i in range(14)]; BL_6 = [(tau * i / 6 + .3, (1.0, .88, 1.10)[i % 3]) for i in range(6)]; MO_ = [(i * 2.39996, 1 if i < 6 else 2, (1.0, .92, 1.06, .96, .88, 1.0, 1.0, .94, 1.04, .9)[i]) for i in range(10)]
BAU = dict(Baum=[('Rosenbaum',)] + [(f'Krone_{g}', x, y, z, w) for x, y, z, g, w in KRO], Farn=[('Farntopf',)] + [(f'Wedel_{n}', 0, .30, 0, w, s) for w, n, s in WE] + [('Leuchtbluete', 0, .31, 0, w, s) for w, s in BL_6], Monstera=[('Monstertopf',)] + [(f'Blatt_{n}', 0, .30, 0, w, s) for w, n, s in MO_])
G_ = lambda x=0, y=0, z=0, w=0, s=1: T(x, -z, y, w) @ M.Scale(s, 4)
def probe_():
    W_ = os.environ.get('P', 'Baum,Farn,Monstera').split(','); n = len(W_); br = float(os.environ.get('BR', '1.05')); hz = float(os.environ.get('HZ', '.62')); ab = float(os.environ.get('AB', '3.0'))
    def szene():
        for i, w in enumerate(W_):
            for t in BAU[w]: stelle('ZP_' + t[0], T((i - (n - 1) / 2) * br, 0, 0, .3) @ G_(*t[1:]))
    probe(os.environ.get('BILD_', 'probe.jpg'), szene, (0, -ab, hz + ab * .22), (0, 0, hz), int(os.environ.get('B', '1500')), int(os.environ.get('H', '900')), 16, float(os.environ.get('MM', '40')))
if __name__ == '__main__': fertig('ZP', 'zp', 1024 if Q else 2048, probe_=probe_)
