// Miniaturen der Arena-Bausteine für die Weltenkarte (karteninhalt.js): wenige Dreiecke, die Farbe aus dem Atlas steckt in den Ecken (Alpha = Glut).
//   ZIEL=<Ordner aus werk.py> MESHOPT=… node karte.mjs <Nr>   →  v2/assets/arena/a<Nr>_karte.bin und a<Nr>_karte_mobil.bin
//   BAUTEN='../dorf' JE=150,44 MIN=20 … node karte.mjs 1  (dorf_farbe.png und dorf_glut.png neben dem Ordner ZIEL)   →  Dorfkit: v2/assets/bauten/b1_karte*.bin
//   BAUTEN='b2 b2d' … node karte.mjs 2   →  Bauten aus tools/bauten: v2/assets/bauten/b2_karte.bin und b2_karte_mobil.bin
// Aufbau: Länge des Kopfs (u32), Kopf {name: [erste Ecke, Ecken, erster Index, Indizes, Maß, 0]}, Lagen i16×4, Normalen i8×4, Farben u8×4, Dreiecke u16
import { lesen as lesePackung } from '../assets/packen.mjs';
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url'; import { lies, netzteil, S } from '../assets/glb_lesen.mjs';
const OHNE = /Kuppel|Krone|Rippe|Kette|Korb|Girlande/;   // hängt über der Arena und nähme auf der Karte nur die Sicht
const BAU = process.env.BAUTEN?.trim().split(/\s+/), N = process.argv[2], ZIEL = process.env.ZIEL || 'bl/aus', O = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../v2/assets/arena'), K = 1024, OB = path.join(O, '../bauten');
const bild = (art, was = `AR${N}`) => execFileSync('python3', ['-c', `import sys; from PIL import Image; Image.MAX_IMAGE_PIXELS = None; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert('RGB').resize((${K}, ${K}), Image.BOX).tobytes())`, `${ZIEL}/${was}_${art}.png`], { maxBuffer: 1 << 26 });
const MASSE = { 1: [4.7, 18.7, 12], 2: [6.0, 22.6, 12], 3: [5.6, 19.5, 16], 5: [6.5, 30.3, 16] }, KRONEN = JSON.parse(fs.readFileSync(path.join(O, '../../js/arenaplan.js'), 'utf8').match(/KRONEN = (\[\[.*?\]\]);/)[1]);
const roh = (datei) => execFileSync('python3', ['-c', `import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert('RGB').resize((${K}, ${K}), Image.BOX).tobytes())`, datei], { maxBuffer: 1 << 26 }), BF = BAU ? null : roh(`${O}/boden${N}_farbe.webp`), BG = BAU ? null : roh(`${O}/boden${N}_glut.webp`);
const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
const KITS = BAU ? BAU.map(g => ({ g, G: lies(`${OB}/${g}_mobil.glb`), FA: bild('farbe', g), GL: bild('glut', g) })) : [{ G: lies(`${O}/a${N}_mobil.glb`), FA: bild('farbe'), GL: bild('glut') }];
// Häuser und kleine Türme (NAH): Netz aus den Fernstufen des Kits, jede Fläche mit ihrer eigenen Farbe aus dem Atlas. Gemittelt über Dach und Wand würden sie zu grauen Steinen
const NAH = /_(Haus|Kapelle|Muehle|Warte|Fluegel|Brunnen|Schmiede|Schenke|Speicher|Pochwerk|Zelt|Stand)/;
const liste = (datei, k) => { const M = new Map(), b = lesePackung(datei), n = b.readUInt32LE(0), I = new Uint16Array(new Uint8Array(b.subarray(4 + n)).buffer); for (const [name, i, e, z, ...L] of JSON.parse(b.subarray(4, 4 + n))) if (L[k * 2 + 1]) M.set(name + '|' + i, I.subarray(L[k * 2], L[k * 2] + L[k * 2 + 1])); return M; };
const ort = (U, V) => (Math.min(K - 1, Math.max(0, Math.floor(V * K))) * K + Math.min(K - 1, Math.max(0, Math.floor(U * K)))) * 3;

// Raster: alle Ecken einer Zelle fallen zusammen (Mittelwert), was dabei zu Strichen wird, fällt weg. Verträgt lose Quader, an denen meshoptimizer hängen bleibt
function raster(I, P, zelle) {
  const Z = new Map(), je = new Map(), nr = (i) => { if (je.has(i)) return je.get(i); const k = [0, 1, 2].map(c => Math.round(P[i * 3 + c] / zelle)).join(); let z = Z.get(k); if (!z) Z.set(k, z = [0, 0, 0, 0, Z.size]); for (let c = 0; c < 3; c++) z[c] += P[i * 3 + c]; z[3]++; je.set(i, z[4]); return z[4]; };
  const D = [], schon = new Set(); for (let t = 0; t < I.length; t += 3) { const a = nr(I[t]), b = nr(I[t + 1]), c = nr(I[t + 2]); if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), k = m === a ? `${a},${b},${c}` : m === b ? `${b},${c},${a}` : `${c},${a},${b}`; if (schon.has(k)) continue; schon.add(k); D.push(a, b, c); }
  return { D, E: [...Z.values()].map(z => [z[0] / z[3], z[1] / z[3], z[2] / z[3]]) };
}
// Dreiecke samt Eckennormalen (flach, nur bei ähnlicher Richtung gemittelt)
function kanten(D, E) {
  const L = [], N1 = [], I = []; const F = []; for (let t = 0; t < D.length; t += 3) { const [a, b, c] = [E[D[t]], E[D[t + 1]], E[D[t + 2]]], u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); F.push([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); }
  const an = E.map(() => []); D.forEach((e, i) => an[e].push(i / 3 | 0)); const neu = new Map(); D.forEach((e, i) => { const f = F[i / 3 | 0], fl = Math.hypot(...f) || 1, n = [0, 0, 0]; for (const j of an[e]) { const g = F[j], gl = Math.hypot(...g) || 1; if ((f[0] * g[0] + f[1] * g[1] + f[2] * g[2]) / fl / gl > 0.62) for (let c = 0; c < 3; c++) n[c] += g[c]; } const l = Math.hypot(...n) || 1, q = n.map(v => v / l), k = e + '|' + q.map(v => Math.round(v * 5)).join(); if (!neu.has(k)) { neu.set(k, L.length); L.push(E[e]); N1.push(q); } I.push(neu.get(k)); });
  return { L, N: N1, I };
}
// jede Fläche mit eigener Farbe: gemittelt über sieben Stellen im Dreieck; gleiche Ecken (Lage, Richtung, Farbe) werden zusammengelegt
function flach(T, I, FA, GL, LP, LN, LF, LI) {
  const schon = new Map(); for (let t = 0; t < I.length; t += 3) {
    const e = [I[t], I[t + 1], I[t + 2]], X = e.map(v => [T.P[v * 3], T.P[v * 3 + 1], T.P[v * 3 + 2]]), u = X[1].map((v, c) => v - X[0][c]), w = X[2].map((v, c) => v - X[0][c]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N); if (l < 1e-6) continue;
    const f = [0, 0, 0, 0, 0, 0], ST = [[1 / 3, 1 / 3, 1 / 3], [.7, .15, .15], [.15, .7, .15], [.15, .15, .7], [.45, .45, .1], [.1, .45, .45], [.45, .1, .45]]; for (const b of ST) { const o = ort(b[0] * T.W[e[0] * 5 + 3] + b[1] * T.W[e[1] * 5 + 3] + b[2] * T.W[e[2] * 5 + 3], b[0] * T.W[e[0] * 5 + 4] + b[1] * T.W[e[1] * 5 + 4] + b[2] * T.W[e[2] * 5 + 4]); for (let c = 0; c < 3; c++) { f[c] += lin[FA[o + c]] / 7; f[c + 3] += lin[GL[o + c]] / 7; } }
    const h = Math.max(f[3], f[4], f[5], 1e-4), g = Math.min(1, h * 1.6), F4 = [...[0, 1, 2].map(c => Math.min(1, (f[c] * 1.35 + 0.012) * (1 - g) + f[c + 3] / h * g)).map(x => Math.min(255, Math.round(Math.sqrt(x) * 255 / 12) * 12)), Math.min(255, Math.round(g * 255 / 24) * 24)], n = N.map(v => Math.round(v / l * 12) / 12);
    for (const x of X) { const k = [...x.map(v => Math.round(v * 50)), ...n, ...F4].join(); let i = schon.get(k); if (i === undefined) { schon.set(k, i = LP.length / 3); LP.push(...x); LN.push(...n); LF.push(...F4); } LI.push(i); } }
}
const JE = (process.env.JE || '460,130').split(',').map(Number), MIN = +(process.env.MIN || 40);
for (const [zusatz, ziel] of [['', JE[0]], ['_mobil', JE[1]]]) {
  const kopf = {}, P = [], Q = [], F = [], I = []; let v0 = 0, i0 = 0, D = 0;
  for (const { g: kit, G, FA, GL } of KITS) { const FERN = BAU && liste([`${OB}/${kit}_horizont.bin`, `${OB}/${kit}_mobil_horizont.bin`].find(f => fs.existsSync(f)), 0); for (const top of G.J.scenes[0].nodes) {
    const { J } = G;
    const q = J.nodes[top]; if (OHNE.test(q.name)) continue; const LP = [], LN = [], LF = [], LI = []; let mass = 0;
    for (const p of J.meshes[q.mesh].primitives) {
      const T = netzteil(G, p); const nah = BAU && NAH.test(q.name) && FERN.get(q.name + '|' + J.meshes[q.mesh].primitives.indexOf(p)); if (nah) { flach(T, nah, FA, GL, LP, LN, LF, LI); for (const x of LP) mass = Math.max(mass, Math.abs(x)); continue; }
      const n = T.I.length / 3, anteil = Math.max(MIN, Math.round(ziel * Math.min(2.2, Math.max(0.35, Math.sqrt(n / 900))) * (/Bergfried/.test(q.name) ? 6 : /Schaedel|Ahnenbaum|Thron|Nord|^B\d_(Tor|Turm)/.test(q.name) ? 3 : 1))); let gross = 0; for (const x of T.P) gross = Math.max(gross, Math.abs(x));
      let Z = n > anteil ? S.simplify(T.I, T.Q, 3, anteil * 3, 0.35, ['ErrorAbsolute', 'Prune'])[0] : T.I, zelle = gross / 60, R = raster(Z, T.P, 0.004); for (; R.D.length > anteil * 3; zelle *= 1.12) R = raster(Z, T.P, zelle); const M = kanten(R.D, R.E), { L } = M;
      // Farbe: jedes ursprüngliche Dreieck färbt die nächste Ecke, die in dieselbe Richtung schaut (nach Fläche gewichtet)
      const C = new Float64Array(L.length * 7), m = [0, 0, 0];
      for (let t = 0; t < T.I.length; t += 3) {
        const [i, j, k] = T.I.subarray(t, t + 3), X = (e, c) => T.P[e * 3 + c], u = [0, 1, 2].map(c => X(j, c) - X(i, c)), w = [0, 1, 2].map(c => X(k, c) - X(i, c)), nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0], fl = Math.hypot(nx, ny, nz); if (fl < 1e-9) continue;
        for (let c = 0; c < 3; c++) m[c] = (X(i, c) + X(j, c) + X(k, c)) / 3; const f = [0, 0, 0, 0, 0, 0]; for (const [b, d, e] of [[.34, .33, .33], [.7, .15, .15], [.15, .7, .15], [.15, .15, .7]]) { const o = ort(T.W[i * 5 + 3] * b + T.W[j * 5 + 3] * d + T.W[k * 5 + 3] * e, T.W[i * 5 + 4] * b + T.W[j * 5 + 4] * d + T.W[k * 5 + 4] * e); for (let c = 0; c < 3; c++) { f[c] += lin[FA[o + c]] / 4; f[c + 3] += lin[GL[o + c]] / 4; } }
        let best = -1, bd = 1e9; for (let e = 0; e < L.length; e++) { const o = L[e], d = (o[0] - m[0]) ** 2 + (o[1] - m[1]) ** 2 + (o[2] - m[2]) ** 2; if (d >= bd) continue; const g = M.N[e]; if ((g[0] * nx + g[1] * ny + g[2] * nz) / fl < 0.25) continue; bd = d; best = e; }
        if (best < 0) continue; for (let c = 0; c < 6; c++) C[best * 7 + c] += f[c] * fl; C[best * 7 + 6] += fl; }
      // Ecken ohne eigene Farbe nehmen die der nächsten gefärbten
      const voll = L.map((_, e) => e).filter(e => C[e * 7 + 6]), b0 = LP.length / 3; L.forEach((o, e) => {
        let s = e; if (!C[e * 7 + 6]) { let bd = 1e9; for (const x of voll) { const d = (o[0] - L[x][0]) ** 2 + (o[1] - L[x][1]) ** 2 + (o[2] - L[x][2]) ** 2; if (d < bd) { bd = d; s = x; } } } const f = [0, 1, 2, 3, 4, 5].map(c => C[s * 7 + c] / (C[s * 7 + 6] || 1));
        const h = Math.max(f[3], f[4], f[5], 1e-4), g = Math.min(1, h * 1.6), farbe = [0, 1, 2].map(c => Math.min(1, (f[c] * 1.35 + 0.012) * (1 - g) + f[c + 3] / h * g));
        for (let c = 0; c < 3; c++) { LP.push(o[c]); LN.push(M.N[e][c]); mass = Math.max(mass, Math.abs(o[c])); } LF.push(...farbe.map(x => Math.round(Math.sqrt(x) * 255)), Math.round(g * 255)); }); for (const i of M.I) LI.push(i + b0); }
    dazu(q.name, LP, LN, LF, LI, mass); } }
  if (!BAU) { boden(!zusatz); if (N === '1') krone(!zusatz); }
  function dazu(name, LP, LN, LF, LI, mass) { const n = LP.length / 3; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { P.push(Math.round(LP[i * 3 + c] / mass * 32767)); Q.push(Math.round(LN[i * 3 + c] * 127)); } P.push(0); Q.push(0); } F.push(...LF); I.push(...LI); kopf[name] = [v0, n, i0, LI.length, +mass.toFixed(5), 0]; v0 += n; i0 += LI.length; D += LI.length / 3; }
  // Gemalter Boden als Scheibe mit Eckfarben (Aufteilung der Bilder wie bodennetz in arenen.js)
  function boden(fein) {
    const [r0, R, n] = MASSE[N], [W, B] = fein ? [n * 14, 34] : [n * 6, 15], LP = [], LN = [], LF = [], LI = [], farbe = (a, r) => { const f = [0, 0, 0, 0, 0, 0]; let k = 0; for (const da of [-0.3, 0, 0.3]) for (const dr of [-0.3, 0, 0.3]) { const w = a + da / W * Math.PI * 2, q = Math.min(R, Math.max(0, r + dr * R / B)); let u, v; if (q < r0) { u = 0.75 + Math.cos(w) * q / r0 * 0.249; v = 0.75 + Math.sin(w) * q / r0 * 0.249; } else { const t = ((w / Math.PI / 2 * n) % (n * 2) + n * 2) % (n * 2); u = (Math.floor(t) % 2 ? 1 - t % 1 : t % 1) * 0.5; v = (q - r0) / (R - r0); } const o = ort(u, 1 - v); for (let c = 0; c < 3; c++) { f[c] += lin[BF[o + c]]; f[c + 3] += lin[BG[o + c]]; } k++; } return f.map(x => x / k); };
    const ecke = (a, r) => { const f = farbe(a, r), h = Math.max(f[3], f[4], f[5], 1e-4), g = Math.min(1, h * 1.5); LP.push(Math.cos(a) * r, 0, -Math.sin(a) * r); LN.push(0, 1, 0); LF.push(...[0, 1, 2].map(c => Math.round(255 * Math.sqrt(Math.min(1, (f[c] * 1.35 + 0.012) * (1 - g) + f[c + 3] / h * g)))), Math.round(g * 255)); };
    ecke(0, 0); for (let j = 1; j <= B; j++) for (let i = 0; i < W; i++) ecke(i / W * Math.PI * 2, R * j / B); for (let j = 0; j < B; j++) for (let i = 0; i < W; i++) { const k = (i + 1) % W, a = 1 + (j - 1) * W + i, b = 1 + (j - 1) * W + k; if (!j) LI.push(0, 1 + i, 1 + k); else LI.push(a, a + W, b + W, a, b + W, b); }
    dazu(`AR${N}_Boden`, LP, LN, LF, LI, R);
  }
  // Laubkrone der Ahneneiche: ein Ballen je Astspitze (arenaplan.js KRONEN)
  function krone(fein) {
    const LP = [], LN = [], LF = [], LI = [], ph = (1 + Math.sqrt(5)) / 2, E0 = [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]].map(v => v.map(x => x / Math.hypot(1, ph))), I0 = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]; let mass = 0, z = 7; const zufall = () => (z = (z * 16807) % 2147483647) / 2147483647;
    let E = E0, D = I0; if (fein) { E = [...E0]; D = []; const M = new Map(), mitte = (a, b) => { const k = Math.min(a, b) + ',' + Math.max(a, b); if (!M.has(k)) { const v = E[a].map((x, i) => x + E[b][i]), l = Math.hypot(...v); M.set(k, E.length); E.push(v.map(x => x / l)); } return M.get(k); }; for (let i = 0; i < I0.length; i += 3) { const [a, b, c] = I0.slice(i, i + 3), p = mitte(a, b), q = mitte(b, c), r = mitte(c, a); D.push(a, p, r, b, q, p, c, r, q, p, q, r); } }
    for (const [x, y, w, s] of KRONEN) { const o = LP.length / 3, r = 3.5 * s; for (const e of E) { const k = 0.86 + 0.28 * zufall(), v = [x + e[0] * r * k, y + e[1] * r * 0.72 * k, w + e[2] * r * k], h = 0.55 + 0.45 * (e[1] * 0.5 + 0.5) + 0.12 * zufall(); LP.push(...v); LN.push(...e); LF.push(Math.round(255 * Math.sqrt(0.16 * h)), Math.round(255 * Math.sqrt(0.30 * h)), Math.round(255 * Math.sqrt(0.05 * h)), 0); mass = Math.max(mass, ...v.map(Math.abs)); } for (const i of D) LI.push(o + i); }
    dazu('AR1_Laub', LP, LN, LF, LI, mass);
  }
  if (v0 > 65535) throw new Error(`zu viele Ecken: ${v0}`);
  const H = Buffer.from(JSON.stringify(kopf)), pad = (4 - H.length % 4) % 4, L = Buffer.alloc(4); L.writeUInt32LE(H.length + pad); const datei = BAU ? `${OB}/b${N}_karte${zusatz}.bin` : `${O}/a${N}_karte${zusatz}.bin`; fs.writeFileSync(datei, Buffer.concat([L, H, Buffer.alloc(pad, 32), Buffer.from(Int16Array.from(P).buffer), Buffer.from(Int8Array.from(Q).buffer), Buffer.from(Uint8Array.from(F).buffer), Buffer.from(Uint16Array.from(I).buffer)]));
  console.log(path.basename(datei), Object.keys(kopf).length, 'Bausteine', v0, 'Ecken', D, 'Dreiecke', Math.round(fs.statSync(datei).size / 1024), 'KB', Object.entries(kopf).map(([k, v]) => k.replace(/^(AR|B)\d_/, '') + ' ' + v[3] / 3).join(' '));
}
