// Macht aus der ersten Stufe einer _fern.bin (bildstufen.mjs mit der Horizont-Entfernung gerechnet, z. B. „rechne … 60,90“) die vierte Stufe <kit>_horizont.bin.
// Bildgeprüfter Ersatz für horizont.mjs bei Bausätzen ohne eigene Rückseiten (_rueck.bin).   node fern2horizont.mjs <auswahl_fern.bin> <kit_horizont.bin>
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs';
const [quelle, ziel] = process.argv.slice(2), B = lesePackung(quelle), kl = B.readUInt32LE(0), I = new Uint16Array(new Uint8Array(B.subarray(4 + kl)).buffer), kopf = [], teile = []; let ab = 0, vor = 0;
for (const [name, i, ecken, zahl, a, l] of JSON.parse(B.subarray(4, 4 + kl))) { vor += zahl / 3; if (a < 0 || !l || l >= zahl) continue; kopf.push([name, i, ecken, zahl, ab, l]); teile.push(Buffer.from(I.slice(a, a + l).buffer)); ab += l; }
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...teile]));
console.log(ziel, kopf.length, 'Teile ·', vor, '→', ab / 3, 'Dreiecke ·', fs.statSync(ziel).size >> 10, 'KB');
