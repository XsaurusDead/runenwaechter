// feinorte.mjs: trägt in v2/js/feinbild.js ein, wo im PC-Modell die feinen Bilder der Brille liegen (Tabelle ORTE: 'Anfang,Länge' je Bild).
//   node tools/assets/feinorte.mjs          nach jeder Änderung an einem PC-Modell und nach packen.mjs ausführen
// Aufgenommen wird jedes Bild, das im Modell <name>_mobil.glb kleiner ist als das gleichnamige in <name>.glb, dort höchstens 2048 Punkte breit ist, nicht schon in LISTE
// steht und nicht unter OHNE fällt (Lage auf dem Netz verschieden). Gepackte Dateien (RWZ1) lassen sich nicht in Abschnitten lesen und bleiben draußen.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { lesen, gepackt } from './packen.mjs';
const hier = path.dirname(fileURLToPath(import.meta.url)), ASSETS = path.join(hier, '../../v2/assets'), ZIEL = path.join(hier, '../../v2/js/feinbild.js');
let q = fs.readFileSync(ZIEL, 'utf8'); const alt = (n) => Function('return ' + new RegExp(`const ${n} = (\\{.*?\\});\\n`, 's').exec(q)[1])(), LISTE = alt('LISTE'), KENNT = alt('ORTE');
const neu = process.argv.includes('--neu') ? new Set(process.argv.slice(process.argv.indexOf('--neu') + 1)) : null;   // --neu name …: weitere Modelle aufnehmen (vorher im Bild prüfen, ob die Lage stimmt)
const bilder = (B) => { const n = B.readUInt32LE(12), J = JSON.parse(B.toString('utf8', 20, 20 + n)), o = 28 + n, M = new Map(); for (const i of J.images || []) { if (i.bufferView === undefined) continue; const v = J.bufferViews[i.bufferView], a = o + (v.byteOffset || 0), D = B.subarray(a, a + v.byteLength); if (D.toString('latin1', 0, 4) === 'RIFF' && D.readUInt32LE(4) === D.length - 8) M.set(i.name, { a, l: D.length, w: breite(D) }); } return M; };
const breite = (D) => { const t = D.toString('latin1', 12, 16); return t === 'VP8X' ? 1 + D.readUIntLE(24, 3) : t === 'VP8L' ? 1 + (D.readUInt16LE(21) & 0x3fff) : D.readUInt16LE(26) & 0x3fff; };
const dateien = (p) => fs.readdirSync(p, { withFileTypes: true }).flatMap(e => e.isDirectory() ? dateien(path.join(p, e.name)) : e.name.endsWith('_mobil.glb') ? [path.join(p, e.name)] : []);
const ORTE = {}; let zahl = 0, bytes = 0; const raus = [];
for (const f of dateien(ASSETS).sort()) {
  const n = path.basename(f, '_mobil.glb'), pc = f.replace('_mobil.glb', '.glb'); if (!(n in KENNT) && !neu?.has(n) || !fs.existsSync(pc)) continue;
  const B = fs.readFileSync(pc); if (gepackt(B)) { raus.push(n + ' (gepackt)'); continue; } const P = bilder(B), M = bilder(lesen(f));
  for (const [b, k] of M) { const g = P.get(b); if (!g || g.w <= k.w || g.w > 2048 || LISTE[n]?.[b] || !neu?.has(n) && !KENNT[n][b]) continue; (ORTE[n] ||= {})[b] = g.a + ',' + g.l; zahl++; bytes += g.l; }
  for (const b in KENNT[n] || {}) if (!ORTE[n]?.[b]) raus.push(n + '.' + b);
}
const schreib = (o) => '{ ' + Object.entries(o).map(([k, v]) => `${/^[A-Za-z_]\w*$/.test(k) ? k : `'${k}'`}: { ${Object.entries(v).map(([a, b]) => `'${a}': '${b}'`).join(', ')} }`).join(', ') + ' }';
q = q.replace(/const ORTE = \{.*?\};\n/s, () => `const ORTE = ${schreib(ORTE)};\n`); fs.writeFileSync(ZIEL, q); console.log(zahl, 'Bilder in', Object.keys(ORTE).length, 'Modellen,', (bytes / 1e6).toFixed(1), 'MB in PC-Modellen'); if (raus.length) console.log('weggefallen:', raus.join(' '));
