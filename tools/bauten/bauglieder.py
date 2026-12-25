# Bauglieder für Häuser, Türme und Mauern aller Ebenen. Baut auf tools/arena/werk.py auf (dort stehen Formen, Stoffe und das Backen).
# Wiederkehrende Teile stehen in „a.gleich(art, n)“: Sie teilen sich n Bildstücke, so bleiben auch 40 m hohe Türme aus der Nähe scharf.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'arena'))
from werk import *
cos, sin = math.cos, math.sin

def gitter(a, P, G, mat, lage=None, zu=None, glatt=True):
    """Netz aus einem Punktgitter P[j][i] mit Bildlage G[j][i] (Meter); Schauseite: links herum gesehen von außen"""
    b = bmesh.new(); l = b.loops.layers.uv.new('G'); X = [[b.verts.new(p) for p in z] for z in P]
    for j in range(len(P) - 1):
        for i in range(len(P[0]) - 1):
            try: f = b.faces.new((X[j][i], X[j][i + 1], X[j + 1][i + 1], X[j + 1][i]))
            except ValueError: continue
            for q, (jj, ii) in zip(f.loops, ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))): q[l].uv = G[jj][ii]
    return a.nimm(b, mat, lage, zu, glatt)
def mantel(a, art, r, z0, z1, mat, n=12, hoch=2.08, nu=2, nv=2, vor=6, lage=None, w0=0.0, weg=None, anlauf=None):
    """Turmwand aus Feldern: r = Radius oder Funktion der Höhe; n = Felder rundum (8 mit nu=1: Achteck); weg(i, j) lässt Felder aus"""
    R = r if callable(r) else (lambda z: r); m = max(1, round((z1 - z0) / hoch)); h = (z1 - z0) / m
    for j in range(m):
        za, zb = z0 + j * h, z0 + (j + 1) * h; rr = (R(za) + R(zb)) / 2; b = tau * rr / n
        for i in range(n):
            if weg and weg(i, j): continue
            W = [w0 + tau * (i + k / nu) / n for k in range(nu + 1)]; Z_ = [za + h * k / nv for k in range(nv + 1)]
            with a.gleich((art, round(R(za), 2), round(R(zb), 2)), vor): gitter(a, [[(cos(w) * R(z), sin(w) * R(z), z) for w in W] for z in Z_], [[(i * b + b * k / nu, z) for k in range(nu + 1)] for z in Z_], mat, lage)
def wand(a, art, b, h, mat, lage, feld=2.2, vor=6, nv=2, z0=0.0, giebel=None):
    """ebene Wand (x von -b/2 bis b/2, schaut nach -y) aus Feldern; giebel = Höhe der Spitze über h"""
    n = max(1, round(b / feld)); m = max(1, round(h / feld)); bb, hh = b / n, h / m
    for j in range(m):
        for i in range(n):
            x0 = -b / 2 + i * bb; z = z0 + j * hh
            with a.gleich((art, round(bb, 2), round(hh, 2)), vor): gitter(a, [[(x0 + bb * k / 2, 0, z + hh * q / nv) for k in range(3)] for q in range(nv + 1)], [[(x0 + bb * k / 2 + 50, z + hh * q / nv) for k in range(3)] for q in range(nv + 1)], mat, lage)
    if giebel:
        J = max(2, round(giebel / 0.9))
        for j in range(J):
            t0, t1 = j / J, (j + 1) / J; w0, w1 = b / 2 * (1 - t0), b / 2 * (1 - t1)
            gitter(a, [[(-w0 + 2 * w0 * k / 4, 0, z0 + h + giebel * t0) for k in range(5)], [(-w1 + 2 * w1 * k / 4, 0, z0 + h + giebel * t1) for k in range(5)]], [[(-w + 2 * w * k / 4 + 50, z0 + h + giebel * t) for k in range(5)] for w, t in ((w0, t0), (w1, t1))], mat, lage)
def dach(a, art, r, z, h, mat, n=16, reihen=None, p=1.25, ueber=0.35, stufe=0.055, lage=None, vor=3, w0=0.0, unter=None, spitz=0.05, nu=1, rippen=None, r_innen=None):
    """geschwungenes Kegeldach aus Schindelreihen: p > 1 lässt die Traufe ausschwingen; rippen = (Stoff, Anzahl, Dicke)"""
    J = reihen or max(5, round(h / 0.62)); R = lambda t: spitz + (r + ueber - spitz) * (1 - t) ** p; b = tau * r / n
    for j in range(J):
        t0, t1 = j / J, (j + 1) / J; ra, rb = R(t0) + stufe, R(t1); za, zb = z + h * t0, z + h * t1
        for i in range(n):
            W = [w0 + tau * (i + k / nu) / n for k in range(nu + 1)]
            with a.gleich((art, r, h, j), vor): s = math.hypot(ra - rb, zb - za); gitter(a, [[(cos(w) * (ra - stufe * 0.9), sin(w) * (ra - stufe * 0.9), za - 0.012) for w in W], [(cos(w) * ra, sin(w) * ra, za) for w in W], [(cos(w) * rb, sin(w) * rb, zb) for w in W]], [[(i * b * (1 - 0.7 * t0) + b * (1 - 0.7 * t0) * k / nu, j * 0.62 + v) for k in range(nu + 1)] for v in (0, 0.02, 0.62)], mat, lage)
    ri = r_innen if r_innen is not None else r * 0.96
    for i in range(n):   # Untersicht der Traufe
        W = [w0 + tau * (i + k / nu) / n for k in range(nu + 1)]
        with a.gleich((art, r, h, 'u'), 2): gitter(a, [[(cos(w) * ri, sin(w) * ri, z + 0.10) for w in W], [(cos(w) * (R(0) + stufe * 0.2), sin(w) * (R(0) + stufe * 0.2), z - 0.01) for w in W]], [[(k, v) for k in range(nu + 1)] for v in (0, 1)], unter or mat, lage)
    if rippen:
        st, k, d = rippen
        for i in range(k):
            w = w0 + tau * i / k
            with a.gleich((art, r, h, 'rippe'), 1): a.rohr([(cos(w) * (R(t) + 0.05), sin(w) * (R(t) + 0.05), z + h * t + 0.02) for t in (0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.97)], [d * 1.4, d, d, d * 0.95, d * 0.85, d * 0.7, d * 0.5], st, 5, lage)
def spitze(a, z, g, mat, lage=None, kugel=None, flocke=None):
    """Dachspitze aus Metall: Tülle, Kugel, Dorn; g = Größe"""
    with a.gleich(('spitze', g), 1):
        a.dreh([(0.20 * g, -0.45 * g), (0.13 * g, -0.05 * g), (0.20 * g, 0.02 * g), (0.20 * g, 0.10 * g), (0.08 * g, 0.18 * g), (0.07 * g, 0.42 * g), (0.20 * g, 0.55 * g), (0.25 * g, 0.72 * g), (0.17 * g, 0.90 * g), (0.06 * g, 1.0 * g), (0.045 * g, 1.7 * g), (0.0, 2.1 * g)], mat, 9, (lage or M.Identity(4)) @ T(0, 0, z))
    if kugel: a.kristall(0.16 * g, 0.9 * g, kugel, (lage or M.Identity(4)) @ T(0, 0, z + 1.75 * g), 6, spitze=0.5)
    if flocke:
        for k in range(3): a.quader((0.09 * g, 0.07 * g, 1.3 * g), flocke, (lage or M.Identity(4)) @ T(0, 0, z + 2.15 * g) @ M.Rotation(k * pi / 3, 4, 'Y') @ T(0, 0, -0.65 * g), fase=0.02)
def kranz(a, art, r, z, n, gr, mat, lage=None, vor=4, w0=0.0, kopf=None, neig=0.0):
    """gleiche Steine rundum: Kragsteine, Zinnen, Zahnschnitt; gr = (Breite tangential, Tiefe radial, Höhe)"""
    for i in range(n):
        w = w0 + tau * i / n; L = (lage or M.Identity(4)) @ T(cos(w) * r, sin(w) * r, z, w + pi / 2)
        with a.gleich((art, gr), vor):
            a.quader(gr, mat, L, fase=min(0.05, min(gr) * 0.2))
            if kopf: kopf(L)
def ringprofil(a, art, profil, mat, n=16, lage=None, vor=3, w0=0.0, nu=1):
    """umlaufendes Gesims: profil = [(r, z), …] von unten nach oben"""
    for i in range(n):
        W = [w0 + tau * (i + k / nu) / n for k in range(nu + 1)]
        with a.gleich((art, tuple(profil)), vor): gitter(a, [[(cos(w) * r, sin(w) * r, z) for w in W] for r, z in profil], [[(i + k / nu, z) for k in range(nu + 1)] for r, z in profil], mat, lage)
def zwergbogen(w, h): k = min(w * 0.62, h * 0.3); return [(-w, 0), (-w, h - k), (-w + k, h), (w - k, h), (w, h - k), (w, 0)]   # Öffnung mit abgeschrägten Schultern (Mine)
def fenster(a, art, b, h, lage, glas, rahmen, stab=None, bogen='spitz', vor=2, bank=None, tief=0.10, br=0.12, schnee=None, sprosse=True, laden=None):
    """Fenster vor der Wand: Rahmen mit Bogen, Scheibe mit Bildlage G, Bank; Ursprung unten Mitte, schaut nach -y"""
    w = b / 2; bo = spitzbogen(w, 0, h * 0.62, h, 5) if bogen == 'spitz' else rundbogen(w, 0, h - w, 8) if bogen == 'rund' else zwergbogen(w, h) if bogen == 'zwerg' else [(-w, 0), (-w, h), (w, h), (w, 0)]
    with a.gleich((art, b, h, bogen), vor):
        a.scheibe(bo, -0.03, glas, lage, uv=(-w, 0, w, h)); a.leiste(bo, [(-0.02, 0.0), (-0.02, -tief), (br * 0.5, -tief - 0.05), (br, -tief), (br, 0.0)], rahmen, lage=lage)
        if sprosse: a.quader((0.05, 0.05, h * 0.94), stab or rahmen, lage @ T(0, -0.055, 0), fase=0.01); [a.quader((b, 0.045, 0.045), stab or rahmen, lage @ T(0, -0.05, h * q), fase=0.01) for q in (0.33, 0.62)]
        a.quader((b + 2.6 * br, tief + 0.16, 0.11), bank or rahmen, lage @ T(0, -(tief + 0.16) / 2 + 0.02, -0.11), fase=0.025)
        if schnee: a.haube((b + 2.2 * br, tief + 0.14, 0.10), schnee, lage @ T(0, -(tief + 0.10) / 2, 0.0))
    if laden:
        for sx in (-1, 1):
            with a.gleich((art, 'laden', b, h), 3): a.quader((b * 0.5, 0.05, h * 0.96), laden, lage @ T(sx * (b * 0.75 + br), -0.05, 0.02), fase=0.015); a.quader((b * 0.44, 0.03, 0.07), rahmen, lage @ T(sx * (b * 0.75 + br), -0.085, h * 0.2), fase=0.01); a.quader((b * 0.44, 0.03, 0.07), rahmen, lage @ T(sx * (b * 0.75 + br), -0.085, h * 0.75), fase=0.01)
def balken(a, p, q, d, mat, rau=0.012, vor=5, fase=0.03, dreh=0.0):
    """Balken von p nach q, Querschnitt d = (Breite, Dicke)"""
    p, q = V(p), V(q); v = q - p; l = v.length; L = M.Translation(p) @ v.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ M.Rotation(dreh, 4, 'Z')
    with a.gleich(('balken', mat, d, round(l * 2) / 2), vor): a.quader((d[0], d[1], l), mat, L, fase=fase, rau=rau)
def stamm(a, p, q, r, mat, hirn, vor=6, n=8):
    """Rundholz mit Schnittflächen"""
    p, q = V(p), V(q); v = (q - p).normalized()
    with a.gleich(('stamm', mat, round(r, 2), round((q - p).length * 2) / 2), vor):
        m = [p.lerp(q, t) + V((0, 0, a.r.uniform(-0.012, 0.012))) for t in (0, 0.33, 0.67, 1)]; a.rohr(m, [r * a.r.uniform(0.94, 1.04) for _ in m], mat, n, spitz=False); [a.rohr([e - v * s * 0.004, e + v * s * 0.02], r * 0.93, hirn, n, spitz=False) for e, s in ((p, -1), (q, 1))]
def satteldach(a, art, b, l, z, h, mat, ueber=(0.55, 0.45), reihen=None, spalte=1.1, dick=0.12, lage=None, vor=5, kehle=0.06, bord=None, durch=0.0, unter=None):
    """Satteldach, First läuft in y: b = Breite in x, l = Länge in y, h = Firsthöhe über z; durch = Durchhang; ueber = (Traufe, Ortgang)"""
    L0 = lage or M.Identity(4); s = math.hypot(b / 2, h); nx, nz = h / s, (b / 2) / s; J = reihen or max(4, round((s + ueber[0]) / 0.42)); W = l + 2 * ueber[1]; n = max(2, round(W / spalte))
    for sx in (-1, 1):
        for j in range(J):
            d0, d1 = s + ueber[0] - (s + ueber[0]) * j / J, s + ueber[0] - (s + ueber[0]) * (j + 1) / J   # Abstand vom First hangab
            for i in range(n):
                y0, y1 = -W / 2 + W * i / n, -W / 2 + W * (i + 1) / n
                def P(d, y, o): zz = -durch * (1 - (2 * y / W) ** 2); return (sx * (d * (b / 2) / s + nx * o), y, z + h - d * h / s + nz * o + zz)
                with a.gleich((art, round(W / n, 2), j % 2), vor):
                    Q = [[P(d0, y0, 0.0), P(d0, y1, 0.0)], [P(d0, y0, dick * 0.75), P(d0, y1, dick * 0.75)], [P(d1 - 0.05, y0, 0.03), P(d1 - 0.05, y1, 0.03)]]; Q = Q if sx < 0 else [z_[::-1] for z_ in Q]; Q = [z_[::-1] for z_ in Q]
                    gitter(a, Q, [[(i * 1.1 + k * 1.1, j * 0.42 + v) for k in (0, 1)] for v in (0, 0.03, 0.45)], mat, L0)
        # Untersicht und Giebelbretter
        for yy in (-1, 1):
            e = V((sx * (s + ueber[0]) * (b / 2) / s, yy * W / 2, z + h - (s + ueber[0]) * h / s)); f = V((0, yy * W / 2, z + h)); m_ = L0
            with a.gleich((art, 'ort', round(s, 1)), 4): v = f - e; LL = M.Translation(e + V((0, 0, 0.02))) @ v.to_track_quat('Z', 'Y').to_matrix().to_4x4(); a.quader((0.10, 0.26, v.length + 0.05), bord or mat, L0 @ LL, fase=0.02)
        with a.gleich((art, 'unter', round(l, 1)), 2):
            U = [[(sx * (s + ueber[0]) * (b / 2) / s, -W / 2, z + h - (s + ueber[0]) * h / s - 0.02), (sx * (s + ueber[0]) * (b / 2) / s, W / 2, z + h - (s + ueber[0]) * h / s - 0.02)], [(sx * b / 2 * 0.0, -W / 2, z + h - 0.03), (0, W / 2, z + h - 0.03)]]; U = U if sx > 0 else [z_[::-1] for z_ in U]; gitter(a, [z_[::-1] for z_ in U], [[(0, 0), (l, 0)], [(0, s), (l, s)]], unter or bord or mat, L0)
def schneedach(a, b, l, z, h, ueber=(0.45, 0.35), dick=0.30, mat='schnee', lage=None, unten=0.92, durch=0.0, saat=0.0, teil=0.42, loch=0.0):
    """dicke, runde Schneedecke über einem Satteldach mit unregelmäßiger Unterkante"""
    s = math.hypot(b / 2, h); nx, nz = h / s, (b / 2) / s; W = l + 2 * ueber[1]; ny = max(6, round(W / teil)); ns = max(10, 2 * round((s + ueber[0]) / teil)); X = []
    for i in range(ny + 1):
        y = -W / 2 + W * i / ny; Z_ = []; rand_y = min(1, (min(i, ny - i) / 1.6) ** 0.5) if min(i, ny - i) < 2 else 1
        for k in range(ns + 1):
            u = k / ns * 2 - 1; sx = -1 if u < 0 else 1; lang = (s + ueber[0]) * (unten + 0.10 * noise.noise(V((y * 0.9 + saat, sx * 3.1, 0.2)))); d = abs(u) * lang; o = dick * (1 - abs(u) ** 7) ** 0.5 * (0.35 + 0.65 * rand_y) * (0.85 + 0.45 * noise.noise(V((d * 0.8, y * 0.8 + saat, sx * 7)))) + 0.02
            if abs(u) > 0.93: o = max(-0.03, o - 0.10)
            kuppe = max(0, 1 - d / 0.5) ** 2 * 0.10; Z_.append((sx * (d * (b / 2) / s + nx * o), y * (1 + 0.012 * noise.noise(V((d, saat, 1)))), z + h - d * h / s + nz * o - kuppe - durch * (1 - (2 * y / W) ** 2)))
        X.append(Z_)
    gitter(a, X, [[(0, 0)] * (ns + 1)] * (ny + 1), mat, lage)
def schneekranz(a, r, z, mat='schnee', n=22, dick=0.16, lage=None, bogen=None, saat=0.0, hoch=0.7):
    """Schneewulst auf einer Traufe oder einem Gesims, stellenweise abgerutscht"""
    a0, a1 = bogen or (0, tau); P = []; R = []
    for i in range(n + 1): w = a0 + (a1 - a0) * i / n; q = 0.62 + 0.75 * noise.noise(V((cos(w) * 1.7 + saat, sin(w) * 1.7, saat))); e = min(1, min(i, n - i) / 2) if bogen else 1; P.append((cos(w) * r, sin(w) * r, z)); R.append(max(0.02, dick * q * (0.15 + 0.85 * e)))
    b = bmesh.new(); X = []; m = 6
    for (x, y, zz), q in zip(P, R): c = V((x, y, 0)).normalized(); X.append([b.verts.new(V((x, y, zz)) + c * cos(tau * k / m) * q * 1.15 + V((0, 0, sin(tau * k / m) * q * hoch))) for k in range(m)])
    for A, B in zip(X, X[1:]):
        for k in range(m): b.faces.new((A[k], B[k], B[(k + 1) % m], A[(k + 1) % m]))
    if bogen: b.faces.new(X[0]); b.faces.new(X[-1][::-1])
    else: bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return a.nimm(b, mat, lage)
def zapfenring(a, r, z, n, mat, lang=(0.2, 0.8), dick=0.05, lage=None, bogen=None):
    a0, a1 = bogen or (0, tau)
    for i in range(n):
        w = a0 + (a1 - a0) * (i + a.r.random() * 0.8) / n; l = a.r.uniform(*lang) * (0.5 + 0.5 * a.r.random()); q = dick * (0.6 + 0.8 * l / lang[1])
        with a.gleich(('zapfen', mat), 14): a.dreh([(0.0, -l), (q * 0.55, -l * 0.55), (q, 0.03)], mat, 5, (lage or M.Identity(4)) @ T(cos(w) * r, sin(w) * r, z))
def bruecke(a, art, p, q, br, mat, stich=1.6, dick=0.5, bruest=0.8, deck=None, n=8, zinne=True):
    """Bogenbrücke zwischen zwei Türmen (p, q = Höhe der Lauffläche): Bogen darunter, Brüstung mit Zinnen"""
    p, q = V(p), V(q); v = q - p; l = v.length; w = math.atan2(v.y, v.x); L = M.Translation(p) @ M.Rotation(w, 4, 'Z') @ M.Rotation(-math.asin(v.z / l), 4, 'Y')
    X = [l * i / n for i in range(n + 1)]; U = [-dick - stich * (1 - (1 - (2 * x / l - 1) ** 2) ** 0.5) for x in X]
    for sy in (-1, 1):
        P = [[(x, sy * br / 2, u) for x, u in zip(X, U)], [(x, sy * br / 2, 0) for x in X]]; P = P if sy < 0 else [z_[::-1] for z_ in P]; gitter(a, P, [[(x, u) for x, u in zip(X, U)], [(x, 0) for x in X]], mat, L)
        a.quader((l, 0.24, bruest * 0.55), mat, L @ T(l / 2, sy * (br / 2 - 0.02), 0), fase=0.03); m = max(3, round(l / 0.9))
        if zinne: [a.quader((0.44, 0.26, bruest * 0.55), mat, L @ T(l * (i + 0.5) / m, sy * (br / 2 - 0.02), bruest * 0.5), fase=0.03) for i in range(m)]
    gitter(a, [[(x, br / 2, u) for x, u in zip(X, U)], [(x, -br / 2, u) for x, u in zip(X, U)]], [[(x, 0) for x in X], [(x, br) for x in X]], mat, L); a.quader((l, br, 0.08), deck or mat, L @ T(l / 2, 0, -0.04), fase=0)
def fertig(gruppe, was, kante=4096, glutkante=2048, licht_=None, proben=(6, 2, 2)):
    """schau: Vorschau rendern · backe: Bild backen und GLB schreiben (danach packe.sh)"""
    [b.netz() for b in BAUTEN]; zaehle()
    if was == 'schau':   # SICHT='[[von, nach], …]': eigene Blickpunkte statt der Übersicht
        licht(); import json; S_ = json.loads(os.environ.get('SICHT') or '[]'); [foto(f'{ZIEL}/{gruppe}_nah{i}.jpg', v, n) for i, (v, n) in enumerate(S_)]
        if not S_: bogenfoto(f'{ZIEL}/{gruppe}_schau.jpg')
        return
    B = backe(gruppe, kante, glutkante, rand=3, proben=proben); ausgabe(gruppe, B, licht_=licht_ or dict(weit=3.0, kraft=0.75))
