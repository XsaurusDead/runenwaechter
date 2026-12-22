// Fernstufe für Figuren mit Skelett: zu jedem Netz eine kürzere Dreiecksliste auf denselben Ecken (Gewichte und Bewegung bleiben gültig).
// Datei: Länge des Kopfs, Kopf als JSON [[Datei, Ecken, Indizes, Anfang, Länge], …], danach die Listen (Uint16). Geladen von figurStufen() in assets.js.
//   MESHOPT=… node figurstufe.mjs ziel.bin Anteil Fehler datei.glb …     (Fehler in Metern; nach jeder Änderung an den Figuren neu ausführen)
import fs from 'fs'; import path from 'path'; import { lies, netzteil, vereinfache } from './glb_lesen.mjs';
const [ziel, anteil, fehler, ...dateien] = process.argv.slice(2), kopf = [], daten = []; let ab = 0, vor = 0, nach = 0;
for (const d of dateien) {
  const G = lies(d), name = path.basename(d).replace(/(_mobil)?\.glb$/, '');
  for (const m of G.J.meshes) for (const p of m.primitives) {
    const T = netzteil(G, p), z = T.I.length / 3; if (T.n > 65535 || z < 300) continue; const N = vereinfache(T, z * anteil, +fehler, 0.005, 0.01); vor += z; nach += N.length / 3; console.log(name, z, '→', N.length / 3);
    kopf.push([name, T.n, T.I.length, ab, N.length]); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length;
  }
}
const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten]));
console.log('zusammen', vor, '→', nach, '·', fs.statSync(ziel).size, 'Byte');
