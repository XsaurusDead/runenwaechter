// Horizontliste auf eine neu gerechnete Rückseitendatei umschreiben, ohne sie neu zu rechnen: node horizmerk.mjs <kit>_horizont.bin <alte _rueck.bin> <neue _rueck.bin> <ziel>
// rueckseiten.js hängt je Teil neue Ecken an; Horizontlisten zählen auf diesen Ecken. Vorderseiten bleiben, Rückseiten kommen aus der Weitstufe der neuen Liste (höchstens ein Viertel, wie horizrueck.mjs).
import fs from 'fs'; import { lesen } from './packen.mjs';
const auf = (p) => { const b = lesen(p), n = b.readUInt32LE(0); return { K: JSON.parse(b.subarray(4, 4 + n)), I: new Uint16Array(new Uint8Array(b.subarray(4 + n)).buffer) }; };
const [h, a, r, z] = process.argv.slice(2), H = auf(h), A = auf(a), R = auf(r), karte = (X) => new Map(X.K.map(e => [e[0] + '#' + e[1], e])), MA = karte(A), MR = karte(R), kopf = [], daten = []; let ab = 0, um = 0, vorn = 0, hinten = 0, fremd = 0;
const neueEcken = (X, e) => { const S = [0, 1, 2, 3].map(k => e[5 + 2 * k] ? X.I.subarray(e[4 + 2 * k], e[4 + 2 * k] + e[5 + 2 * k]) : null), M = new Map(); for (const s of S) if (s) for (const v of s) if (!M.has(v)) M.set(v, e[2] + M.size); return { S, M }; };
for (const [name, i, ecken, zahl, o, l] of H.K) {
  const k = name + '#' + i, alt = MA.get(k), neu = MR.get(k); let L = [...H.I.subarray(o, o + l)], E = ecken, Z = zahl, basis = [ecken, zahl];
  if (alt) { const { S, M } = neueEcken(A, alt); if (ecken === alt[2] + M.size && zahl === alt[3] + (S[0]?.length || 0)) basis = [alt[2], alt[3]]; else if (ecken !== alt[2] || zahl !== alt[3]) fremd++; }
  if (neu && neu[2] === basis[0] && neu[3] === basis[1] || basis[0] !== ecken || basis[1] !== zahl) {
    L = L.filter((_, q) => { const t = q - q % 3; return Math.max(L[t], L[t + 1], L[t + 2]) < basis[0]; }); [E, Z] = basis; um++;
    if (neu && neu[2] === basis[0] && neu[3] === basis[1]) { const { S, M } = neueEcken(R, neu); if (basis[0] + M.size <= 65535) { E += M.size; Z += S[0]?.length || 0; if (S[3] && S[3].length <= L.length / 4) for (let q = 0; q < S[3].length; q += 3) { L.push(M.get(S[3][q]), M.get(S[3][q + 2]), M.get(S[3][q + 1])); hinten++; } } }
  }
  vorn += L.length / 3; const U = Uint16Array.from(L); kopf.push([name, i, E, Z, ab, U.length]); daten.push(Buffer.from(U.buffer)); ab += U.length;
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, B = Buffer.alloc(4); B.writeUInt32LE(K.length + pad); fs.writeFileSync(z, Buffer.concat([B, K, Buffer.alloc(pad, 32), ...daten])); console.log(z.split('/').pop(), kopf.length, 'Einträge,', um, 'umgeschrieben,', vorn, 'Dreiecke, davon', hinten, 'Rückseiten,', fremd, 'passten schon vorher nicht');
