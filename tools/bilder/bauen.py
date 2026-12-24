"""python3 bauen.py <Ordner der Rahmen aus rahmen.mjs> <Zielordner> [Name,Name] [--probe]: baut die Kits schlossbilder.glb und schlossbilder_mobil.glb (oder je Bild eine Probe).
Gebraucht: numpy scipy scikit-image fast-simplification embreex mapbox-earcut fonttools. Danach packen: node ../assets/glb_pack.mjs --ordnung <Dateien>"""
import sys, time
import welt; from welt import *; import szenen
def fassung(name, f, rahmen): D.name = f; D.f = {'pc': 1.0, 'q': 0.42, 'qf': 0.12}[f]; s = szenen.ALLE[name](); return s, s.fertig(rahmen)
if __name__ == '__main__':
    A = [a for a in sys.argv[1:] if not a.startswith('--')]; rahmen, ziel = A[:2]; N = A[2].split(',') if len(A) > 2 else list(szenen.ALLE); probe = '--probe' in sys.argv; pc, mo = Glb(), Glb()
    for n in N:
        t = time.time(); s, q = fassung(n, 'q', rahmen); _, qf = fassung(n, 'qf', rahmen); s, p = fassung(n, 'pc', rahmen); print(n, {k: len(x['F']) for k, x in (('pc', p), ('q', q), ('qf', qf))}, len(s.T), 'Teile', round(time.time() - t), 's', flush=True)
        if probe: g = Glb(); g.bild(s, p, q); g.schreib(f'{ziel}/{n}.glb'); g = Glb(); g.bild(s, q, qf); g.schreib(f'{ziel}/{n}_mobil.glb')
        else: pc.bild(s, p, q); mo.bild(s, q, qf)
    if not probe: pc.schreib(f'{ziel}/schlossbilder.glb'); mo.schreib(f'{ziel}/schlossbilder_mobil.glb')
