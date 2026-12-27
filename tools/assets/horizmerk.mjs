// Horizontliste auf eine neu gerechnete Rückseitendatei umschreiben, ohne sie neu zu rechnen: node horizmerk.mjs <kit>_horizont.bin <alte _rueck.bin> <neue _rueck.bin> <ziel>
// rueckseiten.js hängt je Teil neue Ecken an; Horizontlisten zählen auf diesen Ecken. Vorderseiten bleiben, Rückseiten kommen aus der Weitstufe der neuen Liste (höchstens ein Viertel, wie horizrueck.mjs).
import fs from 'fs'; import { lesen } from './packen.mjs';
const auf = (p) => { const b = lesen(p), n = b.readUInt32LE(0); return { K: JSON.parse(b.subarray(4, 4 + n)), I: new Uint16Array(new Uint8Array(b.subarray(4 + n)).buffer) }; };
const [h, a, r, z] = process.argv.slice(2), H = auf(h), A = auf(a), R = auf(r), karte = (X) => new Map(X.K.map(e => [e[0] + '#' + e[1], e])), MA = karte(A), MR = karte(R), kopf = [], daten = []; let ab = 0, um = 0, vorn = 0, hinten = 0, fremd = 0;
const neueEcken = (X, e) => { const S = [0, 1, 2, 3].map(k => e[5 + 2 * k] ? X.I.subarray(e[4 + 2 * k], e[4 + 2 * k] + e[5 + 2 * k]) : null), M = new Map(); for (const s of S) if (s) for (const v of s) if (!M.has(v)) M.set(v, e[2] + M.size); return { S, M }; };
for (const [name, i, ecken, zahl, ...paare] of H.K) {   // paare: Anfang und Länge der Horizontliste, freiwillig dahinter dasselbe für die Umrissliste (ab der fünften Grenze)
  const k = name + '#' + i, alt = MA.get(k), neu = MR.get(k); let E = ecken, Z = zahl, basis = [ecken, zahl]; const listen = []; for (let q = 0; q < paare.length; q += 2) listen.push([...H.I.subarray(paare[q], paare[q] + paare[q + 1])]);
  if (alt) { const { S, M } = neueEcken(A, alt); if (ecken === alt[2] + M.size && zahl === alt[3] + (S[0]?.length || 0)) basis = [alt[2], alt[3]]; else if (ecken !== alt[2] || zahl !== alt[3]) fremd++; }
  const passt = neu && neu[2] === basis[0] && neu[3] === basis[1];
  if (passt || basis[0] !== ecken || basis[1] !== zahl) {
    for (let n = 0; n < listen.length; n++) { const L = listen[n]; listen[n] = L.filter((_, q) => { const t = q - q % 3; return Math.max(L[t], L[t + 1], L[t + 2]) < basis[0]; }); } [E, Z] = basis; um++;
    if (passt) { const { S, M } = neueEcken(R, neu); if (basis[0] + M.size <= 65535) { E += M.size; Z += S[0]?.length || 0; for (const L of listen) if (S[3] && S[3].length <= L.length / 4) for (let q = 0; q < S[3].length; q += 3) { L.push(M.get(S[3][q]), M.get(S[3][q + 2]), M.get(S[3][q + 1])); hinten++; } } }
  }
  const e = [name, i, E, Z]; for (const L of listen) { const U = Uint16Array.from(L); vorn += U.length / 3; e.push(ab, U.length); daten.push(Buffer.from(U.buffer)); ab += U.length; } kopf.push(e);
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, B = Buffer.alloc(4); B.writeUInt32LE(K.length + pad); fs.writeFileSync(z, Buffer.concat([B, K, Buffer.alloc(pad, 32), ...daten])); console.log(z.split('/').pop(), kopf.length, 'Einträge,', um, 'umgeschrieben,', vorn, 'Dreiecke, davon', hinten, 'Rückseiten,', fremd, 'passten schon vorher nicht');
