// Schreibt v2/js/vorrat.js: welche Dateien jede Ebene über das Schloss hinaus lädt (für js/vorladen.js; ohne den Zauberstab, den lädt das Schloss je nach Wahl). Nach jedem neuen Modellpaket laufen lassen:
//   node tools/vorladen.cjs            (braucht playwright; DREI=<Ordner von three@0.180.0> nimmt three von der Platte statt aus dem Netz)
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const wurzel = path.join(__dirname, '..'), ART = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.css': 'text/css', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(wurzel, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(wurzel) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': ART[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const ort = `http://127.0.0.1:${srv.address().port}/v2/`, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), V = { leicht: {}, voll: {} };
  for (const art of ['leicht', 'voll']) for (const lv of [1, 2, 3, 4, 5]) {
    const p = await b.newPage({ viewport: { width: 160, height: 90 } }), da = [], da0 = { t: 0, n: 0 }, eigen = (q) => q.url().startsWith(ort), fertig = (q) => { if (eigen(q)) { da0.n--; da0.t = Date.now(); } };
    p.on('request', q => { if (eigen(q)) { da0.n++; da0.t = Date.now(); } }); p.on('requestfailed', fertig); p.on('requestfinished', q => { fertig(q); const u = q.url(); if (u.startsWith(ort + 'assets/')) da.push(u.slice(ort.length)); });
    const ruhe = async () => { while (da0.n > 0 || Date.now() - da0.t < 2500) await p.waitForTimeout(100); };   // erst messen, wenn wirklich nichts mehr lädt
    if (process.env.DREI) await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/**', r => r.fulfill({ body: fs.readFileSync(path.join(process.env.DREI, r.request().url().split('three@0.180.0/')[1])), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)|peerjs/, r => r.abort());
    await p.addInitScript(() => { const s = window.setTimeout; window.setTimeout = (f, t, ...a) => s(f, t === 1200 ? 1e8 : t, ...a); });   // Ebene 1 nicht von selbst laden
    await p.goto(`${ort}index.html?skip=60${art === 'leicht' ? '&leicht=1' : ''}`); await p.waitForFunction(() => window.__g, null, { timeout: 120000 }); await ruhe(); const vor = new Set(da);
    await p.evaluate((lv) => window.__g.loadLevel(lv), lv); await ruhe();
    const gr = (u) => { try { return fs.statSync(path.join(wurzel, 'v2', u)).size; } catch { return -1; } };
    V[art][lv] = [...new Set(da)].filter(u => !vor.has(u) && !u.includes('?') && !u.includes('zauberstaebe/') && gr(u) > 0).sort((x, y) => gr(y) - gr(x) || (x < y ? -1 : 1)); console.log(art, lv, V[art][lv].length, 'Dateien', (V[art][lv].reduce((s, u) => s + gr(u), 0) / 1e6).toFixed(1), 'MB'); await p.close();
  }
  fs.writeFileSync(path.join(wurzel, 'v2/js/vorrat.js'), '// Erzeugt von tools/vorladen.cjs: Dateien je Ebene, die das Schloss noch nicht geladen hat (größte zuerst)\nexport const VORRAT = ' + JSON.stringify(V, null, 1).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'") + ';\n');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
