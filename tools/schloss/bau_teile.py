# Fenstermaßwerk für bau.py und halle.py
from stoffe import *
def masswerk(a, w, z0, k, s, y, mat='eiche'):
    a.quader((0.055, 0.07, s - z0 - 0.12), mat, T(0, y, z0), fase=0.015); [a.quader((2 * w, 0.045, 0.04), mat, T(0, y, z), fase=0.012) for z in (z0 + (k - z0) * 0.36, z0 + (k - z0) * 0.72)]
    for sx in (-1, 1): a.leiste([(sx * w / 2 + x, z) for x, z in spitzbogen(w / 2 - 0.02, k - 0.15, k - 0.05, k + w * 0.75, 6)], [(-0.02, y - 0.03), (0.025, y - 0.03), (0.025, y + 0.03), (-0.02, y + 0.03)], mat, glatt=False)
    r = w * 0.30; a.leiste([(r * math.cos(tau * i / 14), k + (s - k) * 0.55 + r * math.sin(tau * i / 14)) for i in range(14)], [(0, y - 0.035), (0.05, y - 0.035), (0.05, y + 0.03), (0, y + 0.03)], mat, zu_=True, glatt=False)
