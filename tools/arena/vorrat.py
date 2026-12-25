# Trägt die Dateien der Kampfarena N in die Vorladeliste ein (v2/js/vorrat.js, größte zuerst), ohne den langen Lauf von tools/vorladen.cjs. Aufruf: python3 vorrat.py 2 3
# Dazu die Bauten der Ebene (assets/bauten/b<N>*, tools/bauten/packe.sh)
import glob, os, re, sys
V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../v2/'); p = V + 'js/vorrat.js'; s = open(p).read()
for n in sys.argv[1:]:
    for art, dateien in (('leicht', ('a%s_mobil.glb', 'a%s_mobil_fern.bin', 'a%s_rueck.bin', 'a%s_horizont.bin', 'boden%s_farbe.webp', 'boden%s_relief_mobil.webp', 'boden%s_glut_mobil.webp', 'a%s_karte_mobil.bin', 'a%s_figuren_mobil.glb', 'a%s_figuren_mobil_fern.bin', 'a%s_mine_mobil.glb', 'a%s_mine_fern.bin')), ('voll', ('a%s.glb', 'a%s_fern.bin', 'a%s_rueck.bin', 'boden%s_farbe.webp', 'boden%s_relief.webp', 'boden%s_glut.webp', 'a%s_karte.bin', 'a%s_figuren.glb', 'a%s_figuren_fern.bin', 'a%s_mine.glb', 'a%s_mine_fern.bin'))):
        a = s.index(' leicht: {') if art == 'leicht' else re.search(r'^ (?!leicht)\w+: \{', s, re.M).start(); i = s.index(f'\n  {n}: [', a) + 1; j = s.index(']', i)
        alt = [q for q in re.findall(r"'([^']+)'", s[i:j]) if not re.search(rf'arena/(a|boden){n}[_.]|bauten/b{n}[a-z]?[_.]', q)]; bau = [os.path.relpath(q, V) for q in glob.glob(f'{V}assets/bauten/b{n}*') if (re.search(r'(_mobil\.(glb|bin)|_fern\.bin|_horizont\.bin)$', q) if art == 'leicht' else not re.search(r'_mobil\.|_horizont\.', q))]; neu = sorted(bau + alt + ['assets/arena/' + d % n for d in dateien if os.path.exists(V + 'assets/arena/' + d % n)], key=lambda q: -os.path.getsize(V + q)); s = s[:i] + f'  {n}: [\n' + ',\n'.join(f"   '{q}'" for q in neu) + '\n  ' + s[j:]
open(p, 'w').write(s); print('eingetragen:', *sys.argv[1:])
