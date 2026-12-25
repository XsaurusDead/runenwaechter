# Bauplan aus plan.py in v2/js/dorf.js schreiben:  python3 jsbau.py <v2/js/dorf.js>
import plan, sys, re
def z(v): s = f'{v:.3f}'.rstrip('0').rstrip('.'); s = '0' if s in ('-0', '') else s; return s.replace('0.', '.', 1) if s.startswith('0.') else s.replace('-0.', '-.', 1) if s.startswith('-0.') else s
zeilen = [f"  {h}: '" + ' '.join(f"{t[0][3:]},{z(t[1])},{z(t[2])},{z(t[3])},{z(t[4])}" for t in T) + "'," for h, T in plan.HAEUSER.items()]
p = sys.argv[1]; s = open(p).read(); a, b = s.index('const PLAN = {'), s.index('};   // Ende Bauplan'); open(p, 'w').write(s[:a] + 'const PLAN = {\n' + '\n'.join(zeilen) + '\n' + s[b:])
