# Ein Baustein, senkrecht auf eine Ebene gezeichnet: Farbe, Normale, Tiefe je Bildpunkt (Strahlen gegen das feine PC-Netz)
import json, numpy as np
from PIL import Image
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
Image.MAX_IMAGE_PIXELS = None
class Teil:
    def __init__(s, T, bild):
        s.P = np.array(T['P']).reshape(-1, 3); W = np.array(T['W']).reshape(-1, 5); s.N, s.U = W[:, :3], W[:, 3:]; s.I = np.array(T['I']).reshape(-1, 3); s.bild = bild
        A, B, C = (s.P[s.I[:, k]] for k in range(3)); s.FN = np.cross(B - A, C - A); s.B = {}
    def baum(s, n):   # nur Flächen, die zum Betrachter schauen: das Spiel zeichnet einseitig, und bei dünnen Ziegeln liegt die Unterseite genau auf der Oberseite
        k = tuple(np.round(n, 4))
        if k not in s.B: J = np.where(s.FN @ n > 0)[0]; s.B[k] = (BVHTree.FromPolygons([Vector(p) for p in s.P], [tuple(map(int, t)) for t in s.I[J]], all_triangles=True), J)
        return s.B[k]
    # Ecke o, Kanten a, b (Vektoren in m), Blick gegen n; w × h Bildpunkte, ss Strahlen je Achse. Reihe 0 liegt bei b = 1 (oben im Bild)
    def zeichne(s, o, a, b, n, w, h, ss=3, weg=6.0, tief=1e9):
        o, a, b, n = map(lambda q: np.array(q, float), (o, a, b, n)); F = np.zeros((h, w, 3)); R = np.zeros((h, w, 3)); Z = np.zeros((h, w)); C = np.zeros((h, w)); H, Wb = s.bild.shape[:2]; d = Vector(-n); baum, J = s.baum(n)
        for y in range(h * ss):
            pb = 1 - (y + .5) / (h * ss)
            for x in range(w * ss):
                p = o + a * ((x + .5) / (w * ss)) + b * pb + n * weg; l, nn, i, t = baum.ray_cast(Vector(p), d)
                if i is None or t - weg > tief: continue
                i = J[i]
                A, Bq, Cq = s.P[s.I[i]]; v0, v1, v2 = Bq - A, Cq - A, np.array(l) - A; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; q = d00 * d11 - d01 * d01
                if q == 0: continue
                v = (d11 * d20 - d01 * d21) / q; u = (d00 * d21 - d01 * d20) / q; g = np.array([1 - v - u, v, u]); uv = g @ s.U[s.I[i]]; N = g @ s.N[s.I[i]]
                F[y // ss, x // ss] += s.bild[min(H - 1, int(uv[1] % 1 * H)), min(Wb - 1, int(uv[0] % 1 * Wb))]; R[y // ss, x // ss] += N * (1 if N @ n > 0 else -1); Z[y // ss, x // ss] += weg - t; C[y // ss, x // ss] += 1
        k = np.maximum(C, 1)[..., None]; return F / k, R / k, Z / k[..., 0], C / ss ** 2
def lade(datei, png): B = np.asarray(Image.open(png).convert('RGB')).astype(np.float32); return {n: Teil(t[0], B) for n, t in json.load(open(datei)).items()}
