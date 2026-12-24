// Holt den Goldrahmen des Bildes „Magier“ (0,85 × 1,10 m) aus den Kits der Zauberbilder, je Fassung nah und fern: node rahmen.mjs <Zielordner>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { lies } from '../assets/glb_lesen.mjs';
const A = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../v2/assets'), ziel = process.argv[2], RAHMEN = new Set([10, 11, 12, 14]); fs.mkdirSync(ziel, { recursive: true });
for (const [datei, nah, fern] of [['zauberbilder', 'pc', 'pf'], ['zauberbilder_mobil', 'q', 'qf']]) {
  const G = lies(`${A}/${datei}.glb`), k = G.J.nodes.find(n => n.name === 'ZB_Magier'), p = G.J.meshes[k.mesh].primitives[0], P = G.komma(G.les(p.attributes.POSITION)), N = G.les(p.attributes.NORMAL), F = G.les(p.attributes._ZBF).A, T = G.les(p.attributes._ZBT).A, I = G.les(p.indices).A, c = P.length / (T.length / 4), nc = N.A.length / (T.length / 4);
  for (const [name, a, b] of [[nah, 0, k.extras.nah], [fern, k.extras.nah, I.length]]) {
    const neu = new Map(), aus = { P: [], N: [], F: [], T: [], I: [] };
    for (let i = a; i < b; i += 3) { if (!RAHMEN.has(T[I[i] * 4 + 1])) continue; for (let e = 0; e < 3; e++) { const v = I[i + e]; if (!neu.has(v)) { neu.set(v, neu.size); for (let q = 0; q < 3; q++) { aus.P.push(P[v * c + q] * 4); aus.N.push(N.A[v * nc + q] / 127); } for (let q = 0; q < 4; q++) { aus.F.push(F[v * 4 + q]); aus.T.push(T[v * 4 + q]); } } aus.I.push(neu.get(v)); } }
    fs.writeFileSync(`${ziel}/rahmen_${name}.json`, JSON.stringify(aus)); console.log(name, aus.I.length / 3, 'Dreiecke', neu.size, 'Ecken', [...new Set(aus.T.filter((_, i) => i % 4 === 1))]);
  }
}
