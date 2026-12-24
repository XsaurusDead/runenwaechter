// Muster der Teppiche zeichnen: node zeichne.cjs <Zielordner> <Bildpunkte je Meter> [Name,Name]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const [ziel, ppm, nur] = process.argv.slice(2); fs.mkdirSync(ziel, { recursive: true });
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('FEHLER', e.message)); await p.setContent('<html><body></body></html>'); await p.addScriptTag({ path: path.join(__dirname, 'muster.js') });
  for (const n of nur ? nur.split(',') : await p.evaluate(() => Object.keys(window.TEPPICHE))) { const [f, h] = await p.evaluate(([n, q]) => window.zeichneTeil(n, q), [n, +ppm]); fs.writeFileSync(path.join(ziel, n + '_farbe.png'), Buffer.from(f, 'base64')); fs.writeFileSync(path.join(ziel, n + '_hoehe.png'), Buffer.from(h, 'base64')); }
  await b.close(); })().catch(e => { console.error(e.message); process.exit(1); });
