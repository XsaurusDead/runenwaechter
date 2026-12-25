# Bauplan der fünf Häuser in Spielachsen: (Teil, x, y, z, Drehung um die Hochachse)
import json, math
P2 = math.pi / 2
def haus(W, L, vorn, hinten, rechts, links, ecke, dach, giebel, extra):
    T = []; n = lambda q: 'NH_' + q
    for i, t in enumerate(vorn): T.append((n(t), -W + 1 + 2 * i, 0, L, 0))
    for i, t in enumerate(hinten): T.append((n(t), -W + 1 + 2 * i, 0, -L, 2 * P2))
    for i, t in enumerate(rechts): T.append((n(t), W, 0, -L + 1 + 2 * i, P2))
    for i, t in enumerate(links): T.append((n(t), -W, 0, -L + 1 + 2 * i, -P2))
    for x, z, r in ((W, L, 0), (W, -L, P2), (-W, -L, 2 * P2), (-W, L, -P2)): T.append((n(ecke), x, 0, z, r))
    for i in range(L): z = -L + 1 + 2 * i; T += [(n('D_' + dach), 0, 0, z, P2), (n('D_' + dach), 0, 0, z, -P2), (n('First_' + dach), 0, 0, z, P2)]
    T += [(n(f'D_{dach}_R'), 0, 0, -L, P2), (n(f'D_{dach}_L'), 0, 0, L, P2), (n(f'D_{dach}_R'), 0, 0, L, -P2), (n(f'D_{dach}_L'), 0, 0, -L, -P2), (n(f'First_{dach}_E'), 0, 0, L, -P2), (n(f'First_{dach}_E'), 0, 0, -L, P2), (n('Giebel_' + giebel[0]), 0, 0, L, 0), (n('Giebel_' + giebel[1]), 0, 0, -L, 2 * P2)]
    for x in range(W): [T.append((n('Boden'), -W + 1 + 2 * x, 0, -L + 1 + 2 * z, P2 * ((x + z) % 2) * 2)) for z in range(L)]
    for z in ((-2, 0, 2) if L == 4 else (-1, 1)): T.append((n(f'Balken_{2 * W}'), 0, 0, z, 0))
    return T + [(n(e[0]), *e[1:]) for e in extra]
ARM = lambda x, z, r=0: [('Laternenarm', x, 2.40, z, r), ('Laterne', x + 0.57 * math.sin(r), 2.49, z + 0.57 * math.cos(r), r)]
E_ = 0.08   # so weit vor der Hausecke sitzt der Arm
ECKE = lambda W, L: ARM(W + E_, L + E_, P2 / 2) + ARM(-W - E_, L + E_, -P2 / 2) if W > 0 else ARM(W - E_, L + E_, -P2 / 2)
HAEUSER = {
 'h1': haus(3, 4, ('F_Fenster_T', 'F_Tuer', 'F_Fenster_T'), ('F_Raute', 'F_Mann', 'F_Seite_T'), ('F_Seite_T', 'F_Kreuz', 'F_Fenster_T', 'F_Mann'), ('F_Raute', 'F_Seite_T', 'F_Mann', 'F_Fenster_T'), 'F_Ecke', 'Rot', ('F_1', 'F_2'),
   [('Gaube_Rot', 0, 0, 1.4, P2), ('Gaube_Rot', 0, 0, 0, -P2), ('Kamin_F', 1.61, 0, -1.62, 0), ('Vordach_Rot', 0, 0, 4, 0), ('Tuer_F', -0.60, 0, 3.92, 1.62), *ECKE(3, 4)]),
 'h2': haus(3, 3, ('S_Fenster', 'S_Tuer', 'S_Fenster'), ('S_Feld_1', 'S_Feld_2', 'S_Fenster'), ('S_Feld_2', 'S_Fenster', 'S_Feld_1'), ('S_Feld_1', 'S_Fenster', 'S_Feld_2'), 'S_Ecke', 'Schuppe', ('S', 'S'),
   [('Gaube_Schuppe', 0, 0, -0.9, P2), ('Eckturm', 3, 0, 3, 0), ('Wetterfahne', 3, 9.42, 3, 0.7), ('Kamin_S', -1.6, 0, 0.47, 0), ('Tuer_S', -0.60, 0, 2.92, 1.62), *ECKE(-3, 3), *ARM(1.0, 3.10)]),
 'h3': haus(3, 4, ('F_Fenster_R', 'F_Tuer', 'F_Fenster_R'), ('F_Mann', 'F_Kreuz', 'F_Seite_R'), ('F_Fenster_R', 'F_Mann', 'F_Seite_R', 'F_Raute'), ('F_Kreuz', 'F_Fenster_R', 'F_Raute', 'F_Seite_R'), 'F_Ecke', 'Gold', ('G_1', 'F_2'),
   [('Gaube_Gold', 0, 0, 1.8, P2), ('Gaube_Gold', 0, 0, -1.6, -P2), ('Gaube_Gold', 0, 0, 1.6, -P2), ('Kamin_F', 1.61, 0, -1.62, 0), ('Vordach_Gold', 0, 0, 4, 0), ('Tuer_G', -0.60, 0, 3.92, 1.62), *ECKE(3, 4)]),
 'h4': haus(3, 4, ('K_Fenster', 'K_Tuer', 'K_Fenster'), ('K_Mann', 'K_Kreuz', 'K_Seite'), ('K_Seite', 'K_Kreuz', 'K_Fenster', 'K_Mann'), ('K_Mann', 'K_Fenster', 'K_Kreuz', 'K_Seite'), 'F_Ecke', 'Reet', ('K_1', 'K_2'),
   [('Gaube_Reet', 0, 0, 1.2, P2), ('Gaube_Reet', 0, 0, 0, -P2), ('Kamin_F', 1.61, 0, -1.62, 0), ('Vordach_Reet', 0, 0, 4, 0), ('Tuer_K', -0.60, 0, 3.92, 1.62), ('Holzstoss', 3.13, 0, 3, P2), *ECKE(3, 4)]),
 'h5': haus(2, 3, ('B_Fenster', 'B_Tuer'), ('B_Feld', 'B_Fenster'), ('B_Feld', 'B_Fenster', 'B_Geraet'), ('B_Feld', 'B_Fenster', 'B_Feld'), 'B_Ecke', 'Schindel', ('B', 'B'),
   [('Vordach_Schindel', 1, 0, 3.05, 0), ('Tuer_B', 0.40, 0, 2.92, 1.62), ('Holzstoss', -2.14, 0, 2, -P2), *ECKE(-2, 3)]),
}
def turm(unten, oben, helm, extra):   # unten/oben: je Seite (vorn, rechts, hinten, links) zwei Wandstücke von links nach rechts, von außen gesehen
    T = []; n = lambda q: 'NH_' + q
    for y, S, ecke in ((0, unten, 'S_Ecke'), (3.12, oben, 'F_Ecke' if helm else 'S_Ecke')):
        for k, paar in enumerate(S):
            r = P2 * k; c, s = math.cos(r), math.sin(r); r = r - 4 * P2 if k == 3 else r
            for q, t in zip((-1, 1), paar): T.append((n(t), q * c + 2 * s, y, -q * s + 2 * c, r))
            T.append((n(ecke), c * 2 + s * 2, y, -s * 2 + c * 2, r)); y and helm and T.append((n('T_Kranz'), 2 * s, y, 2 * c, r))
    T += [(n('T_Helm_' + helm), 0, 6.24, 0, 0), (n('Wetterfahne'), 0, 11.70, 0, 0.7)] if helm else [(n('T_Ruine'), 0, 6.24, 0, 0)]
    return T + [(n(e[0]), *e[1:]) for e in extra]
HAEUSER.update({
 't1': turm((('S_Feld_2', 'S_Tuer'), ('S_Feld_1', 'S_Fenster'), ('S_Fenster', 'S_Feld_2'), ('S_Feld_2', 'S_Feld_1')), (('F_Mann', 'F_Fenster_T'), ('F_Kreuz', 'F_Seite_T'), ('F_Fenster_T', 'F_Raute'), ('F_Mann', 'F_Seite_T')), 'Rot', [('Tuer_S', 0.40, 0, 1.92, 1.62), *ECKE(2, 2), ('T_Banner_R', -1.0, 2.62, 2.05, 0)]),
 't2': turm((('S_Feld_2', 'S_Tuer'), ('S_Feld_2', 'S_Fenster'), ('S_Fenster', 'S_Feld_2'), ('S_Feld_2', 'S_Feld_1')), (('F_Kreuz', 'F_Fenster_R'), ('F_Mann', 'F_Seite_R'), ('F_Raute', 'F_Fenster_R'), ('F_Seite_R', 'F_Kreuz')), 'Schuppe', [('Tuer_S', 0.40, 0, 1.92, 1.62), *ECKE(2, 2), ('T_Banner_T', -1.0, 2.62, 2.05, 0)]),
 't0': turm((('S_Ruine_1', 'S_Ruine_Tuer'), ('S_Ruine_2', 'S_Ruine_1'), ('S_Ruine_1', 'S_Ruine_2'), ('S_Ruine_2', 'S_Ruine_1')), (('S_Ruine_2', 'S_Ruine_1'), ('S_Ruine_1', 'S_Ruine_2'), ('S_Ruine_2', 'S_Ruine_1'), ('S_Ruine_1', 'S_Ruine_2')), None, []),
})
HAEUSER['h2'] = [('NH_D_Schuppe_T', *t[1:]) if t[0] == 'NH_D_Schuppe_L' and t[3] > 0 else t for t in HAEUSER['h2']]   # Dachrand ohne Pfettenkopf, sonst stößt er durch den Eckturm (eckschnitt.py)
if __name__ == '__main__': print(json.dumps({k: [[t[0]] + [round(v, 4) for v in t[1:]] for t in v] for k, v in HAEUSER.items()}))
