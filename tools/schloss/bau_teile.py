# Fenstermaßwerk und Bogenrahmen für bau.py und halle.py: gerundete Stäbe, Nasen in den Spitzbögen, Vierpass im Ring
from fein import *
import fein
def ringplatz(w, k, s):   # größter Ring, der über den beiden Spitzbögen und unter dem Fensterbogen Platz hat: (Höhe der Mitte, Halbmesser innen)
    f = lambda b, h: ((h * h - b * b) / (2 * b), (h * h + b * b) / (2 * b)); c, R = f(w, s - k); c1, R1 = f(w / 2 - 0.02, w * 0.75 + 0.05)
    g = lambda z: min(R - math.hypot(c, z - k) - 0.045, math.hypot(w / 2 + c1, z - k + 0.05) - R1 - 0.020); z = max((k + (s - k) * i / 200 for i in range(200)), key=g); return z, g(z) - 0.050
def masswerk(a, w, z0, k, s, y, mat='eiche'):
    PC = not fein.MOBIL; nb = 14 if PC else 6; R_ = (lambda P: rundung(P, 60, True, 24)) if PC else (lambda P: P); stab = R_([(-0.020, y + 0.030), (-0.022, y - 0.012), (-0.010, y - 0.034), (0.013, y - 0.034), (0.026, y - 0.012), (0.024, y + 0.030)])
    zr, r = ringplatz(w, k, s); [a.leiste([(0, za), (0, zb)], R_([(-0.028, y + 0.066), (-0.030, y + 0.010), (-0.016, y - 0.034), (0.016, y - 0.034), (0.030, y + 0.010), (0.028, y + 0.066)]), mat) for za, zb in ((z0, zr - r - 0.03),)]; [a.leiste([(-w, z), (w, z)], R_([(0, y + 0.022), (0, y - 0.010), (0.010, y - 0.024), (0.030, y - 0.024), (0.040, y - 0.010), (0.040, y + 0.022)]), mat) for z in (z0 + (k - z0) * 0.36, z0 + (k - z0) * 0.72)]
    for sx in (-1, 1):
        a.leiste([(sx * w / 2 + x, z) for x, z in spitzbogen(w / 2 - 0.02, k - 0.15, k - 0.05, k + w * 0.75, nb)], stab, mat)
        if PC:   # Kleeblattnasen: zwei Bögen treffen sich in einer Spitze
            B_ = spitzbogen(w / 2 - 0.02, k - 0.15, k - 0.05, k + w * 0.75, nb)[:nb + 2]; p0, p1 = B_[max(1, nb // 5)], B_[int(nb * 0.80)]; na = (-w * 0.20, k + w * 0.30)
            for s2 in (-1, 1):
                for (ax, az), (bx, bz), aus in ((p0, na, 0.36), (na, p1, 0.36)):
                    dx, dz = bx - ax, bz - az; a.rohr([(sx * w / 2 - s2 * (ax + dx * t_ - dz * aus * math.sin(pi * t_) * 0.75), y - 0.004, az + dz * t_ + dx * aus * math.sin(pi * t_) * 0.75) for t_ in (j_ / 7 for j_ in range(8))], 0.0105, mat, 6, spitz=False)
                niete(a, (sx * w / 2 - s2 * na[0], y - 0.014, na[1]), 0.015, 'gold', None, 0.9, 8)
    a.leiste(kreis(r, 0, zr, 40 if PC else 14), R_([(0, y + 0.030), (-0.002, y - 0.014), (0.010, y - 0.038), (0.036, y - 0.038), (0.050, y - 0.014), (0.050, y + 0.030)]), mat, zu_=True)
    if PC:   # Vierpass
        for i in range(4): w_ = pi / 4 + i * pi / 2; c, d = math.cos(w_), math.sin(w_); q_ = r * 0.40; a.rohr([(c * r * 0.50 + q_ * math.cos(w_ + t), y - 0.004, zr + d * r * 0.50 + q_ * math.sin(w_ + t)) for t in (-2.05 + 4.1 * j / 14 for j in range(15))], 0.0105, mat, 7)
        for i in range(4): c, d = math.cos(i * pi / 2), math.sin(i * pi / 2); a.rohr([(0, y - 0.010, zr), (c * r * 0.26, y - 0.007, zr + d * r * 0.26), (c * r * 0.485, y - 0.004, zr + d * r * 0.485)], [0.0085, 0.0070, 0.0100], mat, 6)   # Speichen: tragen den Knopf in der Mitte
        niete(a, (0, y - 0.018, zr), 0.034, 'gold', None, 0.8, 10)
