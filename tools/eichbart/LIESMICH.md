# Eichbart, der Waldriese (Eigenbau)

Der ganze Boss entsteht aus Zahlen: Volumenfelder für Körper, Kopf, Bart, Hände und Geweih, feste Flächen für Stein, Gold, Laub und Stoff, gemalte Bilder und Clips aus Schlüsselhaltungen.

Braucht Python mit numpy, scipy, scikit-image, xatlas, fast-simplification und Pillow (Ordner über `PYLIB`) und Node mit meshoptimizer (`MESHOPT`). Aus diesem Ordner, Zwischenstände liegen in `../aus`:

1. `python3 bau.py 1 neu` und `python3 bau.py 0` – Netze (1 = PC, 0 = Brille) und Bildplatz
2. `python3 malen.py 1` und `python3 malen.py 0 2048` – Farbe, Relief, Glut
3. `python3 raus.py 1` und `python3 raus.py 0` – 41 Knochen, Gewichte, GLB
4. `node ../assets/glb_pack.mjs <roh.glb>` – erst das Netz packen, danach die Clips schreiben (umgekehrt gehen die Clips kaputt)
5. `node clips.mjs <roh.glb> <clip.glb>`, dann `node ../figuren/erneuere.mjs ForestGiant <clip.glb> <ForestGiant.glb>`
6. Fernstufen mit `../assets/figurstufe.mjs` neu rechnen
