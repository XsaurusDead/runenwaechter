// Schreibt die Fassung des Spiels in v2/index.html (vor jedem Veröffentlichen laufen lassen):
//   node tools/fassung.mjs          (--pruefen: nur nachsehen, ob sie stimmt)
// GitHub Pages lässt Browser jede Datei zehn Minuten zwischenspeichern. Ohne Prüfsumme an der Adresse bekommt, wer kurz nach einem Update neu
// lädt, alte und neue Skripte gemischt. Die Import-Karte hängt jedem Skript seine Prüfsumme an; modulepreload holt alle gleichzeitig.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { packeAlle } from './assets/packen.mjs';
const wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), v2 = path.join(wurzel, 'v2'), seite = path.join(v2, 'index.html');
const summe = (b) => createHash('sha256').update(b).digest('hex').slice(0, 10), DREI = 'https://cdn.jsdelivr.net/npm/three@0.180.0/';

// Neue Modelle und Listen verlustfrei packen (tools/assets/packen.mjs), bevor Größen und Fassung feststehen
if (!process.argv.includes('--pruefen')) { const r = packeAlle(); if (r.n) console.log('gepackt:', r.n, 'Dateien,', (r.vor / 1e6).toFixed(1), '→', (r.nach / 1e6).toFixed(1), 'MB'); }
// Lage der feinen Brillen-Bilder in den PC-Modellen (v2/js/feinbild.js)
if (!process.argv.includes('--pruefen')) console.log(execFileSync(process.execPath, [path.join(wurzel, 'tools/assets/feinorte.mjs')]).toString().trim());

// Dateigrößen (kB) zu den Listen in vorrat.js: Daraus rechnet die Reisetafel den Ladestand
{ const d = path.join(v2, 'js', 'vorrat.js'), alt = fs.readFileSync(d, 'utf8'), kopf = alt.split('export const KB')[0].trimEnd(), KB = {}; for (const m of kopf.matchAll(/'(assets\/[^']+)'/g)) { const f = path.join(v2, m[1]); if (fs.existsSync(f)) KB[m[1]] = Math.max(1, Math.round(fs.statSync(f).size / 1000)); }
  const neu = kopf + '\nexport const KB = ' + JSON.stringify(KB).replace(/"/g, "'") + ';\n'; if (neu !== alt && !process.argv.includes('--pruefen')) fs.writeFileSync(d, neu); }

// Alle Skripte, die main.js direkt oder über andere lädt
const skripte = new Map(), addons = new Set();
(function lies(datei) {
  if (skripte.has(datei)) return; const t = fs.readFileSync(datei, 'utf8'); skripte.set(datei, summe(t));
  for (const m of t.matchAll(/(?:^|[\s;}])(?:import|export)\s*(?:[\w*{][^'"`;]*?\sfrom\s*)?['"]([^'"]+)['"]/g)) { if (m[1].startsWith('three/addons/')) addons.add(m[1].slice(13)); else if (m[1].startsWith('.')) lies(path.resolve(path.dirname(datei), m[1])); }
})(path.join(v2, 'js', 'main.js'));
const web = (d) => { const r = path.relative(v2, d).split(path.sep).join('/'); return r.startsWith('.') ? r : './' + r; };
const liste = [...skripte].map(([d, s]) => [web(d), s]).sort((a, b) => a[0] < b[0] ? -1 : 1);
// Modelle, Klänge und Bilder zählen mit Name und Größe
const dateien = []; (function geh(d) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const p = path.join(d, e.name); if (e.isDirectory()) geh(p); else dateien.push(web(p) + ':' + fs.statSync(p).size); } })(path.join(v2, 'assets'));

let html = fs.readFileSync(seite, 'utf8'); const [A, E] = ['<!-- fassung:anfang (tools/fassung.mjs) -->', '<!-- fassung:ende -->'], a = html.indexOf(A), e = html.indexOf(E); if (a < 0 || e < a) throw new Error('Marken in index.html fehlen');
const rumpf = (html.slice(0, a) + html.slice(e)).replace(/js\/main\.js\?v=\w+/, 'js/main.js').replace(/skin\.css\?v=\w+/, 'skin.css'), stil = summe(fs.readFileSync(path.join(wurzel, 'sternensiegel', 'skin.css'))), fassung = summe(JSON.stringify([liste, dateien, rumpf, stil]));   // stil: Aussehen des Startmenüs
const karte = { imports: { three: DREI + 'build/three.module.min.js', 'three/addons/': DREI + 'examples/jsm/', ...Object.fromEntries(liste.map(([n, s]) => [n, `${n}?v=${s}`])) } };
const vor = [DREI + 'build/three.module.min.js', DREI + 'build/three.core.min.js', ...[...addons].sort().map(x => DREI + 'examples/jsm/' + x), ...liste.map(([n, s]) => `${n}?v=${s}`)];
const block = `${A}\n<meta name="fassung" content="${fassung}">\n<script type="importmap">${JSON.stringify(karte)}</script>\n${vor.map(u => `<link rel="modulepreload" href="${u}"${u.startsWith('http') ? ' crossorigin' : ''}>`).join('\n')}\n`;
const neu = (html.slice(0, a) + block + html.slice(e)).replace(/src="js\/main\.js(\?v=\w+)?"/, `src="js/main.js?v=${skripte.get(path.join(v2, 'js', 'main.js'))}"`).replace(/skin\.css(\?v=\w+)?"/, `skin.css?v=${stil}"`);
// VR-Turbo: dieselbe Seite mit super-three (three-Abspaltung von A-Frame, MIT). Sie zeichnet auf der Quest beide Augen in einem Durchgang, das halbiert die Zeichenkommandos
const TURBO = path.join(v2, 'turbo.html'), turbo = neu.replaceAll(DREI + 'build/', 'https://cdn.jsdelivr.net/npm/super-three@0.181.0/build/').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>window.RW_TURBO = true;</script>');
if (process.argv.includes('--pruefen')) { if (!fs.existsSync(TURBO) || fs.readFileSync(TURBO, 'utf8') !== turbo) { console.log('turbo.html veraltet: node tools/fassung.mjs laufen lassen'); process.exit(1); } console.log(neu === html ? 'Fassung stimmt: ' + fassung : 'Fassung veraltet: node tools/fassung.mjs laufen lassen'); process.exit(neu === html ? 0 : 1); }
fs.writeFileSync(seite, neu); fs.writeFileSync(TURBO, turbo); console.log('Fassung', fassung, '·', liste.length, 'Skripte,', addons.size, 'three-Zusätze,', dateien.length, 'Dateien');
