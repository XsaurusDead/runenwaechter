// Fernstufen nach Augenmaß: vereinfacht jedes Teil in vielen Einstellungen, zeichnet jede Fassung aus zwölf Richtungen in der Bildgröße, die sie auf ihre Entfernung
// in der Brille hat, vergleicht mit dem vollen Modell (Lücken, Umriss, Farbe, verschmierte Textur) und nimmt je Teil und Stufe die sparsamste Fassung, die besteht:
// kleinstes (Bildfehler + LAMBDA · Dreiecke). Ein Teil wird immer im fertigen Baustein beurteilt: was andere Teile verdecken, darf grob werden.
// Zwei Schritte:
//   1. rechnen   MESHOPT=… [TEIL=k/n] node bildstufen.mjs rechne arbeit_k kit.glb Entfernung1,Entfernung2[,Entfernung3]     (n Läufe nebeneinander, k = 0 … n−1)
//   2. wählen    MESHOPT=… [ALT=…] [LAUT=1] node bildstufen.mjs waehle ziel_fern.bin LAMBDA1,LAMBDA2[,LAMBDA3] arbeit_0 arbeit_1 …     (Sekunden; mit anderem LAMBDA wiederholbar)
//   LAMBDA: so viele fehlerhafte Bildpunkte ist ein gespartes Dreieck wert (Quest 13,13,18, PC 2 bis 5)
//   ALT=<bisherige _fern.bin>   beim Rechnen treten die bisherigen Listen mit an, beim Wählen bleiben ihre Einträge und Stufen erhalten, die hier nicht gerechnet wurden
//   MEHR=a.bin,b.bin           (beim Rechnen) weitere Listen in derselben Bauart treten mit an, z. B. aus tools/arena/stufen.mjs mit anderen STUFEN
//   NICHT=<Regex> (beim Wählen, mit ALT) diese Bausteine behalten ihre bisherigen Listen: alles, vor oder in dem das Spiel eigene Flächen zeigt (Schilder, Spiegel, Fenster)
//   EIGEN=1 auch Bausteine, die schon ein eigenes grobes Netz <Name>_fern haben (hd.js nimmt dann die gerechneten Listen, sobald alle drei Stufen da sind)
//   VON='<Regex>=x,y,z;x,y,z …' diese Bausteine sieht man nur aus den genannten Richtungen (Eckquader stecken in der Wand, Turmkränze stehen um den Helm)
//   SPIEL='<Regex>=1,1,4 …' (beim Wählen) LAMBDA dieser Bausteine je Stufe mal so viel, z. B. damit flache Platten aus MEHR trotz fehlender Balkenköpfe gewinnen
//   PRUEF=1 ALT=<_fern.bin> … rechne - <kit.glb> 8,15,26     rechnet nichts, sondern meldet Fernstufen, durch die man im Spiel hindurchsieht
//   LMAX=40 (beim Rechnen) größtes LAMBDA, mit dem später gewählt werden soll: was mehr Bildfehler je gespartem Dreieck hat, fällt gleich weg
//   LOCH=4 so viel mal schlimmer zählt ein Bildpunkt, durch den man plötzlich hindurchsieht
//   NUR=<Regex> nur diese Bausteine · PXR=1260 Bildpunkte je Radiant
// Braucht python3 mit Pillow (liest die Farbbilder des Kits). Danach weitdeckel.mjs (falls keine dritte Entfernung) und rueckseiten.mjs neu ausführen.
import { lesen as lesePackung } from './packen.mjs';
import fs from 'fs'; import { execFileSync } from 'child_process'; import { lies, netzteil, vereinfache, schuetze, klumpen, S as MS } from './glb_lesen.mjs'; import { dichte, schmier } from './verschmiert.mjs';
const altlesen = (f) => { const B = lesePackung(f), kl = B.readUInt32LE(0), I = new Uint16Array(new Uint8Array(B.subarray(4 + kl)).buffer); return new Map(JSON.parse(B.subarray(4, 4 + kl)).map(e => [e[0] + '|' + e[1], { e, L: [0, 1, 2].map(k => e[5 + 2 * k] && e[4 + 2 * k] >= 0 ? I.subarray(e[4 + 2 * k], e[4 + 2 * k] + e[5 + 2 * k]) : null) }])); };
const ALT = process.env.ALT ? altlesen(process.env.ALT) : new Map(), MEHR = (process.env.MEHR || '').split(',').filter(Boolean).map(altlesen), schreib = (ziel, kopf, daten) => { const K = Buffer.from(JSON.stringify(kopf)), pad = (4 - K.length % 4) % 4, H = Buffer.alloc(4); H.writeUInt32LE(K.length + pad); fs.writeFileSync(ziel, Buffer.concat([H, K, Buffer.alloc(pad, 32), ...daten])); };
const [was, ziel, kit, ent] = process.argv.slice(2); if (was === 'waehle') { waehle(); process.exit(0); }
const VON = (process.env.VON || '').split(' ').filter(Boolean).map(t => { const [re, r] = t.split('='); return [new RegExp(re), r.split(';').map(q => q.split(',').map(Number))]; });
const D = ent.split(',').map(Number), LMAX = +(process.env.LMAX || 40), NUR = new RegExp(process.env.NUR || '.'), PXR = +(process.env.PXR || 1260), [TK, TN] = (process.env.TEIL || '0/1').split('/').map(Number);
const G = lies(kit), { J } = G, namen = new Set(J.scenes[0].nodes.map(i => J.nodes[i].name));
// ---- Farbbilder als rohe Bildpunkte
const TEX = new Map(); { const b = lesePackung(kit), n = b.readUInt32LE(12), B = b.subarray(28 + n); const roh = (i, t) => { const v = J.bufferViews[J.images[i].bufferView]; return execFileSync('python3', ['-I', '-c', t], { input: B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), maxBuffer: 1 << 27 }); };
  const lade = (i) => { if (!TEX.has(i)) TEX.set(i, { gross: +roh(i, `import sys,io;from PIL import Image;print(max(Image.open(io.BytesIO(sys.stdin.buffer.read())).size))`).toString(), stufen: new Map(), hole(n) { if (!this.stufen.has(n)) this.stufen.set(n, roh(i, `import sys,io;from PIL import Image;sys.stdout.buffer.write(Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB').resize((${n},${n}),Image.BOX).tobytes())`)); return this.stufen.get(n); } }); return TEX.get(i); };
  for (const m of J.materials) { const t = m.pbrMetallicRoughness?.baseColorTexture; if (t) { const q = J.textures[t.index], i = q.extensions?.EXT_texture_webp?.source ?? q.source; if (J.images[i]?.bufferView !== undefined) m.bild = lade(i); } } }
// Farbbild in der Auflösung, die das Spiel auf diese Entfernung zeigt (s Bildpunkte je Meter): ein verkleinertes Bild würde verschmierte Dreiecke verschleiern
const bildstufe = (T, s) => { const b = T.M.bild; if (!b) return null; const m = dichte(T).mitte || 1, want = s / m; let n = 256; while (n < want && n * 2 <= b.gross) n *= 2; return [b.hole(n), n]; };
// ---- Blickrichtungen: rechts, oben, vorn
const BL = []; for (const [n, h, a0] of [[8, 0.12, 0.2], [3, 0.62, 0.7], [1, -0.4, 2]]) for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, c = Math.cos(h), v = [Math.sin(a) * c, Math.sin(h), Math.cos(a) * c], r = [Math.cos(a), 0, -Math.sin(a)], o = [v[1] * r[2] - v[2] * r[1], v[2] * r[0] - v[0] * r[2], v[0] * r[1] - v[1] * r[0]]; BL.push([r, o, v]); }
// Das Spiel zeichnet Kit-Stoffe einseitig, auch wenn in der Datei doubleSided steht (toLambert in v2/js/assets.js); beidseitig ist nur Ausgeschnittenes wie Laub und die alten Dachstoffe
const BEIDE = (M) => (M.pbrMetallicRoughness?.baseColorTexture && (M.alphaMode === 'BLEND' || M.alphaMode === 'MASK' || /Leaves|Leaf|Grass|Flowers|Vine|Mushroom|Flag|Banner/i.test(M.name))) || /RoundTiles|WoodTrim|Plaster|UnevenBrick|RockTrim/.test(M.name);
const LI = [0.45, 0.75, 0.48], HG = [70, 110, 190];   // Licht (dazu eins aus Blickrichtung: verdrehte Eckennormalen fallen im Spiel als dunkle Flecken auf), Hintergrund
// ---- Dreiecke eines Teils zeichnen: z (Tiefe), f (Farbe je Bildpunkt)
function zeichne(T, L, [r, o, v], b, z, f) {
  const { X, W, F, M, n } = T, { w, h, s, u0, v0 } = b, px = T.px ||= new Float32Array(n), py = T.py ||= new Float32Array(n), pz = T.pz ||= new Float32Array(n);
  if (T.blick !== v) { T.blick = v; T.bs = 0; } if (T.bs !== s) { T.bs = s; for (let i = 0; i < n; i++) { const x = X[i * 3], y = X[i * 3 + 1], q = X[i * 3 + 2]; px[i] = (x * r[0] + y * r[1] + q * r[2] - u0) * s; py[i] = h - (x * o[0] + y * o[1] + q * o[2] - v0) * s; pz[i] = x * v[0] + y * v[1] + q * v[2]; } }
  const [bild, TB] = bildstufe(T, s) || [null, 0], g = M.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1], em = M.emissiveTexture ? [0, 0, 0] : M.emissiveFactor || [0, 0, 0], zwei = BEIDE(M);
  for (let t = 0; t < L.length; t += 3) { const a = L[t], B = L[t + 1], c = L[t + 2], ax = px[a], ay = py[a], bx = px[B], by = py[B], cx = px[c], cy = py[c]; let fl = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (fl >= 0 && !zwei || fl === 0) continue;   // Bildachse zeigt nach unten: Vorderseiten haben negative Fläche
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); if (x1 < x0 || y1 < y0) continue; const k = 1 / fl;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const qx = x + 0.5, qy = y + 0.5, wb = ((qx - ax) * (cy - ay) - (cx - ax) * (qy - ay)) * k, wc = ((bx - ax) * (qy - ay) - (qx - ax) * (by - ay)) * k, wa = 1 - wb - wc; if (wa < 0 || wb < 0 || wc < 0) continue;
      const tz = wa * pz[a] + wb * pz[B] + wc * pz[c], i = y * w + x; if (tz <= z[i]) continue; z[i] = tz;
      const N = (e) => wa * W[a * 5 + e] + wb * W[B * 5 + e] + wc * W[c * 5 + e]; let nx = N(0), ny = N(1), nz = N(2); const nl = Math.hypot(nx, ny, nz) || 1, li = 0.35 + 0.4 * Math.max(0, (nx * LI[0] + ny * LI[1] + nz * LI[2]) / nl) + 0.35 * Math.max(0, (nx * v[0] + ny * v[1] + nz * v[2]) / nl); let R = 255 * g[0], Q = 255 * g[1], P = 255 * g[2];
      if (bild) { let tu = N(3), tv = N(4); tu -= Math.floor(tu); tv -= Math.floor(tv); const j = (Math.min(TB - 1, tv * TB | 0) * TB + Math.min(TB - 1, tu * TB | 0)) * 3; R *= bild[j] / 255; Q *= bild[j + 1] / 255; P *= bild[j + 2] / 255; }
      if (F) { const s2 = (e) => Math.sqrt(Math.max(0, wa * F[a * 3 + e] + wb * F[B * 3 + e] + wc * F[c * 3 + e])); R *= s2(0); Q *= s2(1); P *= s2(2); }
      f[i * 3] = Math.min(255, R * li + em[0] * 200); f[i * 3 + 1] = Math.min(255, Q * li + em[1] * 200); f[i * 3 + 2] = Math.min(255, P * li + em[2] * 200); } }
}
// Unterschied zweier Bilder in Bildpunkten: über 3×3 gemittelt, damit eine um einen Bildpunkt verrückte Kante nicht zählt; Lücken und falsche Flecken zählen voll
const tmp = [new Float32Array(1), new Float32Array(1)]; let summe = new Float64Array(1);
function anders(f, g, z, y, w, h) { const n = w * h; if (tmp[0].length < n * 4) { tmp[0] = new Float32Array(n * 4); tmp[1] = new Float32Array(n * 4); } const [A, B] = tmp; let i0 = w, i1 = -1, j0 = h, j1 = -1;
  for (let j = 0, i = 0; j < h; j++) for (let x = 0; x < w; x++, i++) { const a = z[i] > -1e8, b = y[i] > -1e8; let r = 0; A[i * 4 + 3] = a === b ? 0 : a ? 130 : -90; for (let e = 0; e < 3; e++) r += Math.abs(A[i * 4 + e] = a || b ? (a ? f[i * 3 + e] : HG[e]) - (b ? g[i * 3 + e] : HG[e]) : 0); if (r > 27 || a !== b) { if (x < i0) i0 = x; if (x > i1) i1 = x; if (j < j0) j0 = j; j1 = j; } }
  if (i1 < 0) return 0; i0 = Math.max(0, i0 - 2); i1 = Math.min(w - 1, i1 + 2); j0 = Math.max(0, j0 - 2); j1 = Math.min(h - 1, j1 + 2);   // nur der Ausschnitt, in dem sich etwas unterscheidet
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let e = 0; e < 4; e++) { const q = (j * w + i) * 4 + e; B[q] = (A[i > i0 ? q - 4 : q] + A[q] + A[i < i1 ? q + 4 : q]) / 3; }
  // je Bildpunkt 0 … 1,6; zusammenhängende Flecken fallen viel stärker auf als dünne Linien und zählen bis zum Fünffachen (Summenbild über 7×7)
  const bw = i1 - i0 + 2, bh = j1 - j0 + 2; if (summe.length < bw * bh) summe = new Float64Array(bw * bh); summe.fill(0, 0, bw * bh);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { let d = 0, loch = 0; for (let e = 0; e < 4; e++) { const q = (j * w + i) * 4 + e, x = (B[j > j0 ? q - w * 4 : q] + B[q] + B[j < j1 ? q + w * 4 : q]) / 3; if (e < 3) d += Math.abs(x); else loch = Math.abs(x); }
    d = Math.min(1.6, Math.max(0, d / 3 - 9) / 70 + Math.max(0, loch - 40) / 50); A[(j * w + i) * 4] = d; const q = (j - j0 + 1) * bw + i - i0 + 1; summe[q] = d + summe[q - 1] + summe[q - bw] - summe[q - bw - 1]; }
  let s = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = A[(j * w + i) * 4]; if (d < 0.01) continue; const l = Math.max(0, i - i0 - 3), r = Math.min(bw - 1, i - i0 + 4), o = Math.max(0, j - j0 - 3), u = Math.min(bh - 1, j - j0 + 4), m = Math.min(1, (summe[u * bw + r] - summe[o * bw + r] - summe[u * bw + l] + summe[o * bw + l]) / 49 / 0.6); s += d * (1 + 4 * m * m); } return s; }
// ---- Kandidaten
function kandidaten(T, d, k) { const z = T.I.length / 3, M = new Map([[z, T.I]]); if (z < 8) return [...M.values()]; const lege = (N) => { if (N && N.length && N.length < T.I.length) { const a = M.get(N.length / 3); M.set(a ? N.length / 3 + M.size / 1e4 : N.length / 3, N); } };
  const px = d / PXR;   // ein Bildpunkt in Metern
  for (const [gn, gu, gf] of [[0.02, 0.04, 0.05], [0.02, 0.3, 0.1], [0.05, 1, 0.3], [0.3, 0.1, 0.1]]) for (const m of [0.35, 0.8, 1.6, 3, 5.5]) { const e = m * px, N = vereinfache(T, 1, e, gn, gu, gf); lege(schuetze(T, N, e, gn, gu, gf, 3 * px, false, (3 * px) ** 2)); if (m > 1) lege(schuetze(T, N, e, gn, gu, gf, 9 * px, false, (9 * px) ** 2)); }
  for (const m of [0.8, 2]) lege(MS.simplifyWithAttributes(T.I, T.Q, 3, T.W, 5, [0.03, 0.03, 0.03, 0.4, 0.4], null, 3, m * px, ['ErrorAbsolute', 'LockBorder'])[0]);   // offene Ränder bleiben stehen: keine Spalten zwischen Ringen und Schäften
  // Textur in Metern gewogen: So wird jede Schindel, jeder Stein für sich schlichter, statt mit dem Nachbarn aus einer anderen Ecke des Farbbilds zu verschmelzen
  if (T.M.bild && dichte(T).mitte) for (const f of [0.25, 1]) for (const m of [0.8, 1.6, 3, 5.5]) { const e = m * px, gu = f / dichte(T).mitte, N = vereinfache(T, 1, e, 0.02, gu, 0.05); lege(schuetze(T, N, e, 0.02, gu, 0.05, 3 * px, false, (3 * px) ** 2)); }
  if (z > 60) for (const q of [0.3, 0.12]) lege(klumpen(T, T.I, z * q, 3 * px, true));
  return [...M.values()]; }
const mal = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; }, lage = (q) => { if (q.matrix) return q.matrix; const [x, y, z, w] = q.rotation || [0, 0, 0, 1], s = q.scale || [1, 1, 1], t = q.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
const PR = new Map(), LOCH = +(process.env.LOCH ?? 4);
// Lücken: Bildpunkte, an denen die Fernstufe den Blick auf Hintergrund oder deutlich weiter hinten Liegendes in anderer Farbe freigibt. Zählen zusätzlich LOCH-fach
const luecke = (q) => { const { f, f2, z, z2 } = q; let n = 0; for (let x = 0; x < z.length; x++) if (z[x] > -1e8 && z2[x] < z[x] - 0.12 && (z2[x] < -1e8 || Math.abs(f2[x * 3] - f[x * 3]) + Math.abs(f2[x * 3 + 1] - f[x * 3 + 1]) + Math.abs(f2[x * 3 + 2] - f[x * 3 + 2]) > 120)) n++; return n; };
const kopf = [], daten = []; let ab = 0, zaehler = 0, t9 = Date.now();
for (const top of J.scenes[0].nodes) {
  const name = J.nodes[top].name; if (!NUR.test(name) || /_(mittel|fern|rand)$/.test(name) || (!process.env.EIGEN && (namen.has(name + '_fern') || namen.has(name + '_mittel')))) continue; if (zaehler++ % TN !== TK) continue;
  const L = []; (function geh(i, m) { const q = J.nodes[i], M = i === top ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : mal(m, lage(q)); if (q.mesh !== undefined) for (const p of J.meshes[q.mesh].primitives) { const T = netzteil(G, p); T.M = J.materials[p.material] || {}; T.X = new Float32Array(T.n * 3); for (let v = 0; v < T.n; v++) for (let e = 0; e < 3; e++) T.X[v * 3 + e] = M[e] * T.P[v * 3] + M[4 + e] * T.P[v * 3 + 1] + M[8 + e] * T.P[v * 3 + 2] + M[12 + e]; L.push(T); } (q.children || []).forEach(c => geh(c, M)); })(top);
  const von = VON.find(([re]) => re.test(name))?.[1];
  const front = L.map(() => D.map(() => [])); D.forEach((d, k) => {
    // Bildausschnitte und Zeichnung des vollen Bausteins je Richtung; je Teil dazu das Bild aller anderen Teile
    const V = BL.map(b => { let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const T of L) for (const i of T.I) { const x = T.X[i * 3], y = T.X[i * 3 + 1], q = T.X[i * 3 + 2], u = x * b[0][0] + y * b[0][1] + q * b[0][2], v = x * b[1][0] + y * b[1][1] + q * b[1][2]; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      const s = Math.min(PXR / d, 460 / Math.max(u1 - u0, v1 - v0, 0.01)), r = 2 / s, w = Math.ceil((u1 - u0 + 2 * r) * s), h = Math.ceil((v1 - v0 + 2 * r) * s), B = { w, h, s, u0: u0 - r, v0: v0 - r }, z = new Float32Array(w * h).fill(-1e9), f = new Float32Array(w * h * 3); for (const T of L) zeichne(T, T.I, b, B, z, f); return { b, B, z, f, z2: new Float32Array(w * h), f2: new Float32Array(w * h * 3), zr: new Float32Array(w * h), fr: new Float32Array(w * h * 3), mal: (PXR / d / s) ** 2 }; });
    const VS = von ? V.filter(q => von.some(w => w[0] * q.b[2][0] + w[1] * q.b[2][1] + w[2] * q.b[2][2] > 0.1)) : V;
    L.forEach((T, i) => { const K = process.env.PRUEF ? [T.I] : kandidaten(T, d, k), alt = ALT.get(name + '|' + i)?.L[k]; if (alt) K.push(alt); for (const M of MEHR) for (const N of M.get(name + '|' + i)?.L || []) if (N && N.length < T.I.length) K.push(N); const E = K.map(() => 0), SCH = K.map(() => 0);
      if (K.length > 1 && T.M.bild) K.forEach((N, j) => { if (N !== T.I) SCH[j] = schmier(T, N) * (PXR / d) ** 2; });   // verschmierte Fläche in Bildpunkten: zählt zusätzlich voll
      if (K.length > 1) for (const q of VS) { q.zr.fill(-1e9); L.forEach((U, j) => { if (j !== i) zeichne(U, U.I, q.b, q.B, q.zr, q.fr); }); K.forEach((N, j) => { if (N === T.I || E[j] === Infinity) return; q.z2.set(q.zr); q.f2.set(q.fr); zeichne(T, N, q.b, q.B, q.z2, q.f2); E[j] = Math.max(E[j], anders(q.f, q.f2, q.z, q.z2, q.B.w, q.B.h) * q.mal + LOCH * luecke(q) * q.mal + SCH[j]); if (process.env.PRUEF && N === alt) { let fl = 0; for (let x = 0; x < q.z.length; x++) if (q.z[x] > -1e8) fl++; const a = luecke(q) / Math.max(fl, 1); if (a > (PR.get(name + '|' + k)?.[0] || 0)) PR.set(name + '|' + k, [a, Math.round(fl * q.mal), N.length / 3, T.I.length / 3]); } if (N !== alt && E[j] > LMAX * (T.I.length - N.length) / 3) E[j] = Infinity; }); }
      // nur was bei weniger Dreiecken nicht schon besser ist, die bisherige Liste immer
      let e = Infinity; const R = K.map((N, j) => [N, E[j], N === alt]).sort((a, b) => a[0].length - b[0].length || a[1] - b[1]); for (const r of R) { if (r[1] < e || r[2]) front[i][k].push(r); e = Math.min(e, r[1]); } }); });
  L.forEach((T, i) => kopf.push([name, i, T.n, T.I.length, front[i].map(F => F.map(([N, E, a]) => { const o = ab; daten.push(Buffer.from(Uint32Array.from(N).buffer)); ab += N.length; return [o, N.length, Math.round(E * 10) / 10, a ? 1 : 0]; }))]));
}
if (process.env.PRUEF) { for (const [n, [a, f, d, v]] of [...PR].sort((x, y) => y[1][0] * y[1][1] - x[1][0] * x[1][1])) if (a * f > 60 && a > 0.01) console.log(n.replace('|', ' Stufe ').replace(/\d$/, z => +z + 1).padEnd(36), 'Lücken ' + (a * 100).toFixed(1) + ' % von', f, 'Bildpunkten ·', v, '→', d, 'Dreiecke'); process.exit(0); }
schreib(ziel, { D, kopf }, daten); console.log(zaehler, 'Bausteine gezählt,', kopf.length, 'Teile gerechnet in', Math.round((Date.now() - t9) / 1000), 's');

function waehle() {
  const SPIEL = (process.env.SPIEL || '').split(' ').filter(Boolean).map(t => { const i = t.lastIndexOf('='); return [new RegExp(t.slice(0, i)), t.slice(i + 1).split(',').map(Number)]; });
  const LA = process.argv[4].split(',').map(Number), neu = [], daten = [], da = new Set(), SU = LA.map(() => [0, 0, 0, 0, 0]), B1 = new Map(); let ab = 0, voll = 0;
  for (const f of process.argv.slice(5)) { const B = lesePackung(f), kl = B.readUInt32LE(0), { D, kopf } = JSON.parse(B.subarray(4, 4 + kl)), I = new Uint32Array(new Uint8Array(B.subarray(4 + kl)).buffer);
    for (const [name, i, n, zahl, F] of kopf) { if (process.env.NICHT && new RegExp(process.env.NICHT).test(name)) continue; voll += zahl / 3; da.add(name + '|' + i); const alt = ALT.get(name + '|' + i), z = B1.get(name) || B1.set(name, [0, ...D.map(() => [0, 0, 0, 0])]).get(name); z[0] += zahl / 3;
      const SP = SPIEL.find(([re]) => re.test(name))?.[1];
      const W = F.map((R, k) => { const la = (LA[k] ?? LA[0]) * (SP?.[k] ?? 1); let b = null; for (const r of R) if (!b || r[2] + la * r[1] / 3 < b[2] + la * b[1] / 3) b = r; const a = R.find(r => r[3]) || [0, zahl, 0]; [a[1] / 3, b[1] / 3, a[2], b[2]].forEach((x, q) => { SU[k][q] += x; z[k + 1][q] += x; }); return I.subarray(b[0], b[0] + b[1]); });
      for (let k = 1; k < W.length; k++) if (W[k].length > W[k - 1].length) W[k] = W[k - 1]; if (W.length < 3 && alt?.L[2]) W[2] = alt.L[2].length < W[1].length ? alt.L[2] : W[1];
      if (W.every(x => x.length > zahl * 0.9)) continue; if (n > 65535) throw new Error('zu viele Ecken: ' + name); const e = [name, i, n, zahl], dort = new Map(); for (const N of W) { let o = dort.get(N); if (o === undefined) { o = ab; dort.set(N, o); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length; } e.push(o, N.length); } neu.push(e); } }
  for (const [k, { e, L }] of ALT) if (!da.has(k)) { const q = e.slice(0, 4), dort = new Map(); L.forEach((N, j) => { if (!N) return e.length > 5 + 2 * j && q.push(e[4 + 2 * j], e[5 + 2 * j]); const s = e[4 + 2 * j] + ',' + N.length; let o = dort.get(s); if (o === undefined) { o = ab; dort.set(s, o); daten.push(Buffer.from(Uint16Array.from(N).buffer)); ab += N.length; } q.push(o, N.length); }); neu.push(q); }
  schreib(ziel, neu, daten); if (process.env.LAUT) for (const [n, z] of B1) console.log(n.padEnd(26), String(Math.round(z[0])).padStart(6), z.slice(1).map(s => `| ${s[0].toFixed(0)} → ${s[1].toFixed(0)} Dreiecke, Fehler ${s[2].toFixed(0)} → ${s[3].toFixed(0)}`).join(' '));
  console.log(B1.size, 'Bausteine,', Math.round(voll), 'Dreiecke voll ·', SU.map((s, k) => `Stufe ${k + 1}: ${Math.round(s[0])} → ${Math.round(s[1])} Dreiecke, Bildfehler ${Math.round(s[2])} → ${Math.round(s[3])}`).join(' · '), '·', fs.statSync(ziel).size, 'Byte');
}
