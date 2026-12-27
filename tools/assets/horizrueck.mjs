// Horizontlisten auf die Ecken nach rueckseiten() umschreiben: node horizrueck.mjs <kit>_horizont.bin <kit>_rueck.bin <ziel>
// rueckseiten.js hängt je Teil neue Ecken und Dreiecke an; horizont() vergleicht Ecken- und Indexzahl danach. Die Rückseiten der Weitstufe (S3) kommen mit, sofern sie höchstens ein Viertel der Liste ausmachen
import fs from 'fs'; import { lesen } from './packen.mjs';
const auf = (p) => { const b = lesen(p), n = b.readUInt32LE(0); return { K: JSON.parse(b.subarray(4, 4 + n)), I: new Uint16Array(new Uint8Array(b.subarray(4 + n)).buffer) }; };
const [h, r, z] = process.argv.slice(2), H = auf(h), R = auf(r), M = new Map(R.K.map(e => [e[0] + '#' + e[1], e])), kopf = [], daten = []; let ab = 0, um = 0, rs = 0;
for (const [name, i, ecken, zahl, a, l] of H.K) { let L = H.I.slice(a, a + l), E = ecken, Z = zahl; const e = M.get(name + '#' + i);
  if (e && e[2] === ecken && e[3] === zahl) { const S = [0, 1, 2, 3].map(k => e[5 + 2 * k] ? R.I.subarray(e[4 + 2 * k], e[4 + 2 * k] + e[5 + 2 * k]) : null), neu = new Map(); for (const s of S) if (s) for (const v of s) if (!neu.has(v)) neu.set(v, ecken + neu.size);
    if (ecken + neu.size <= 65535) { E += neu.size; Z += S[0]?.length || 0; um++; if (S[3] && S[3].length <= l / 4) { const J = []; for (let q = 0; q < S[3].length; q += 3) J.push(neu.get(S[3][q]), neu.get(S[3][q + 2]), neu.get(S[3][q + 1])); L = Uint16Array.from([...L, ...J]); rs += J.length / 3; } } }
  kopf.push([name, i, E, Z, ab, L.length]); daten.push(Buffer.from(L.buffer, L.byteOffset, L.byteLength)); ab += L.length; }
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, B = Buffer.alloc(4); B.writeUInt32LE(K.length + pad); fs.writeFileSync(z, Buffer.concat([B, K, Buffer.alloc(pad, 32), ...daten])); console.log(z, kopf.length, 'Einträge,', um, 'umgeschrieben,', rs, 'Rückseiten-Dreiecke');
