// Packt Modelle und Listen in v2/assets verlustfrei (js/packung.js packt sie beim Laden wieder aus). Der Dateiname bleibt, erkannt wird die Packung an „RWZ1“ am Anfang.
//   node tools/assets/packen.mjs zu  [Dateien oder Ordner]     packt, was sich lohnt (ohne Angabe: ganz v2/assets; läuft in fassung.mjs vor jedem Veröffentlichen mit)
//   node tools/assets/packen.mjs auf [Dateien oder Ordner]     stellt die ursprünglichen Dateien Byte für Byte wieder her, z. B. vor Blender oder Python
// Werkzeuge in Node lesen über lesen(datei), das nimmt gepackte und rohe Dateien.
// Aufbau: „RWZ1“, Art (1 Byte: 0 = nur Deflate, 1 = Liste aus 16-Bit-Zahlen), 3 Byte frei, rohe Länge (u32), Beginn der Zahlen (u32), dann zlib-Strom.
// Art 1: vorn der Kopf, danach je Zahl der Abstand zur vorigen (Zickzack), erst alle unteren, dann alle oberen Bytes.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const hier = path.dirname(fileURLToPath(import.meta.url)), ASSETS = path.join(hier, '../../v2/assets'), MERK = path.join(hier, 'packen.json');
export const gepackt = (B) => B.length > 16 && B.toString('latin1', 0, 4) === 'RWZ1';

function kopf(art, lang, ab, strom) { const H = Buffer.alloc(16); H.write('RWZ1', 0, 'latin1'); H[4] = art; H.writeUInt32LE(lang, 8); H.writeUInt32LE(ab, 12); return Buffer.concat([H, strom]); }
export function packe(B, liste = false) {
  const wahl = [kopf(0, B.length, 0, zlib.deflateSync(B, { level: 9 }))]; const n = liste && B.length > 8 ? B.readUInt32LE(0) : -1;
  if (n >= 0 && 4 + n <= B.length && n < 1e7) { const N = (B.length - 4 - n) >> 1, o = Buffer.alloc(B.length); B.copy(o, 0, 0, 4 + n); let vor = 0; for (let i = 0; i < N; i++) { const w = B.readUInt16LE(4 + n + i * 2), d = ((w - vor) << 16) >> 16, z = ((d << 1) ^ (d >> 15)) & 65535; vor = w; o[4 + n + i] = z & 255; o[4 + n + N + i] = z >> 8; }
    if (4 + n + N * 2 < B.length) B.copy(o, 4 + n + N * 2, 4 + n + N * 2); wahl.push(kopf(1, B.length, 4 + n, zlib.deflateSync(o, { level: 9 }))); }
  return wahl.reduce((a, b) => b.length < a.length ? b : a);
}
export function entpacke(B) {
  if (!gepackt(B)) return B; const art = B[4], lang = B.readUInt32LE(8), ab = B.readUInt32LE(12), D = zlib.inflateSync(B.subarray(16)); if (D.length !== lang) throw new Error('Packung beschädigt'); if (!art) return D;
  const N = (lang - ab) >> 1, o = Buffer.from(D); let vor = 0; for (let i = 0; i < N; i++) { const z = D[ab + i] | D[ab + N + i] << 8; vor = (vor + ((z >> 1) ^ -(z & 1))) & 65535; o.writeUInt16LE(vor, ab + i * 2); } return o;
}
export const lesen = (datei) => entpacke(fs.readFileSync(datei));

const sammle = (p) => fs.statSync(p).isDirectory() ? fs.readdirSync(p).sort().flatMap(n => sammle(path.join(p, n))) : /\.(glb|bin)$/.test(p) ? [p] : [];
const ersetze = (f, B) => { const t = f + '.neu'; fs.writeFileSync(t, B); fs.renameSync(t, f); };   // neue Datei statt Überschreiben: harte Verweise anderer Kopien bleiben heil
// Packt alles, was sich lohnt; Dateien ohne Gewinn stehen mit Prüfsumme in packen.json und werden beim nächsten Lauf übersprungen
export function packeAlle(orte = [ASSETS], laut = false) {
  let merk = {}; try { merk = JSON.parse(fs.readFileSync(MERK, 'utf8')); } catch (e) { /* erster Lauf */ } const alt = JSON.stringify(merk); let n = 0, vor = 0, nach = 0;
  for (const f of orte.flatMap(sammle)) {
    const B = fs.readFileSync(f), name = path.relative(ASSETS, f).split(path.sep).join('/'); if (gepackt(B)) { delete merk[name]; continue; } const s = createHash('sha256').update(B).digest('hex').slice(0, 12); if (merk[name] === s) continue;
    const P = packe(B, f.endsWith('.bin')), gewinn = 1 - P.length / B.length, ab = f.endsWith('.bin') ? 0.05 : /mobil|quest/i.test(name) ? 0.12 : 0.25; if (gewinn < ab || B.length - P.length < 2000) { merk[name] = s; continue; }
    if (!entpacke(P).equals(B)) throw new Error('Packung stimmt nicht: ' + f); ersetze(f, P); delete merk[name]; n++; vor += B.length; nach += P.length; if (laut) console.log(name, B.length >> 10, '→', P.length >> 10, 'KB'); }
  for (const k of Object.keys(merk)) if (!fs.existsSync(path.join(ASSETS, k))) delete merk[k];
  const neu = Object.fromEntries(Object.entries(merk).sort((a, b) => a[0] < b[0] ? -1 : 1)); if (JSON.stringify(neu) !== alt) fs.writeFileSync(MERK, JSON.stringify(neu, null, 0).replace(/,/g, ',\n') + '\n'); return { n, vor, nach };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , was, ...orte] = process.argv, O = orte.length ? orte : [ASSETS];
  if (was === 'zu') { const r = packeAlle(O, orte.length > 0); console.log(r.n, 'Dateien gepackt:', (r.vor / 1e6).toFixed(1), '→', (r.nach / 1e6).toFixed(1), 'MB'); }
  else if (was === 'auf') { let n = 0; for (const f of O.flatMap(sammle)) { const B = fs.readFileSync(f); if (gepackt(B)) { ersetze(f, entpacke(B)); n++; } } console.log(n, 'Dateien ausgepackt'); }
  else console.log('node tools/assets/packen.mjs zu|auf [Dateien oder Ordner]');
}
