// Morgenhain: hochaufgelöste Modelle für das Offene Grasland (Kits morgenhain.glb und morgenhain_mobil.glb, dazu assets/morgenhain/ mit den Kreaturen
// und dem Wiesenboden). Jeder Baustein MH_<Name> hat Ursprung, Maße und Blickrichtung des bisherigen und tritt in lib an dessen Stelle: Layout,
// Kollision und alle Aufrufe bleiben, wie sie sind. Fehlt das Kit, bleibt alles beim alten Bausatz.
//   <Name>          nah · <Name>_mittel  ab der ersten Grenze · <Name>_fern  ab der zweiten. Bausteine ohne eigene Fernfassung bringen gröbere
//   Dreieckslisten auf denselben Ecken mit (morgenhain_fern.bin, siehe tools/assets/stufen.mjs). StaticBatch wechselt je Zelle, Scatter je Pflanze.
import { ladeLaub, kronen } from './laubwerk.js';
import { ladeBlumen } from './blumenwerk.js';
import * as THREE from 'three';
import { lib, StaticBatch, werte } from './assets.js';
import { kitHD, hatHD, ladeHD, zusatzHD, tauscheHD, ersetze, fuerEbene, bild, lage, KORN } from './hd.js';
export { lage, schwarm } from './hd.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// an: Kit geladen und eingesetzt · leicht: Quest-Fassung · boden, relief: Feinstruktur der Wiese
export const MH = { boden: null, relief: null, get an() { return kitHD('MH').an; }, get leicht() { return kitHD('MH').leicht; } };
export const hatMH = (name) => hatHD('MH', name);
// Umschaltgrenzen in Metern: feste Dinge, Pflanzen und Kleinkram, Bäume, Gras
export const GRENZEN = () => MH.leicht ? { fest: [8, 15, 26, 60, 120], klein: [7, 13, 22], baum: 9, gras: 16, feld: 13, weit: [1e4, 1e4, 40, 70] } : { fest: [18, 46, 90], klein: [12, 28, 40], baum: 20, gras: 28, feld: 18, weit: [1e4, 1e4, 110] };   // weit: ferne Bäume, nur die dritte Stufe zählt

// Trankinhalt: Farbton gehört ins Material (der Manatrank färbt es um), die Ecken behalten nur hell und dunkel
function inhalt(p) {
  const C = p.geo.attributes.color; if (!C) return; const c = new THREE.Color(), s = [0, 0, 0]; let g = 0;
  for (let i = 0; i < C.count; i++) { s[0] += C.getX(i); s[1] += C.getY(i); s[2] += C.getZ(i); } g = Math.max(...s); c.setRGB(s[0] / g, s[1] / g, s[2] / g);
  const F = new Float32Array(C.count * 3); for (let i = 0; i < C.count; i++) F.fill(Math.min(1, Math.max(C.getX(i), C.getY(i), C.getZ(i)) * 1.15), i * 3, i * 3 + 3);
  p.geo.setAttribute('color', new THREE.BufferAttribute(F, 3)); p.mat.color.copy(c); p.mat.emissive.copy(c).multiplyScalar(0.25);
}
// Die Laternen neben den Haustüren liegen im Kit im Ursprung des Hauses statt an ihrem Haken (Drehpunkt doppelt abgezogen): an den Drehpunkt rücken
function hakenlaternen() {
  for (const n of ['A', 'B', 'C']) for (const e of [lib['MH_House' + n], lib['MH_House' + n + '_fern']]) {
    if (!e) continue; const box = new THREE.Box3();
    for (const p of e.parts) { const v = p.mov?.piv; if (v && !p.anHaken && p.geo.boundingBox.distanceToPoint(v) > 1) p.geo.translate(v.x, v.y, v.z); if (v) p.anHaken = true; p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    e.box.copy(box);
  }
}
// Turmfenster: die Laibungssteine ragten innen bis 2 cm durch den Putz (Ebene z = -0.2). Zusammenhängende Steine suchen, hintere Ecken dahinter kürzen
function laibung() {
  for (const p of lib.MH_WallUnevenBrickWindowThinRound?.parts || []) {
    const P = p.geo.attributes.position, I = p.geo.index?.array; if (!I) continue; const n = P.count, w = new Int32Array(n), ort = new Map(), wurzel = (i) => { while (w[i] !== i) i = w[i] = w[w[i]]; return i; };
    for (let i = 0; i < n; i++) { const k = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; w[i] = ort.has(k) ? ort.get(k) : i; if (!ort.has(k)) ort.set(k, i); }
    for (let i = 0; i < I.length; i += 3) { const a = wurzel(I[i]); w[wurzel(I[i + 1])] = a; w[wurzel(I[i + 2])] = a; }
    const boxen = new Map(), v = V(); for (let i = 0; i < n; i++) { const a = wurzel(i); if (!boxen.has(a)) boxen.set(a, new THREE.Box3()); boxen.get(a).expandByPoint(v.fromBufferAttribute(P, i)); }
    for (let i = 0; i < n; i++) { const b = boxen.get(wurzel(i)); if (P.getZ(i) < -0.18 && b.max.z > -0.12 && b.min.y > 1.03 && b.max.x - b.min.x < 0.5 && b.max.y - b.min.y < 0.5) P.setZ(i, -0.18); }
    P.needsUpdate = true;
  }
}
export async function ladeMorgenhain(loadKit, leicht) {
  if (!await ladeHD(loadKit, 'morgenhain', 'MH', leicht) || MH.boden) return;
  // Bausteine, die näher am vollen Modell gebaut sind (runde Formen, Gesichter, Bemalung), ersetzen gleichnamige aus dem Hauptkit
  await zusatzHD(loadKit, 'morgenhain' + (leicht ? '_mobil_plus' : '_plus'), 'MH').catch(e => console.warn('Zusatz fehlt:', e));
  await ladeLaub(loadKit, leicht).catch(e => console.warn('Laubwerk fehlt:', e)); await ladeBlumen(loadKit, leicht).catch(e => console.warn('Blumenwerk fehlt:', e));
  await zusatzHD(loadKit, 'stage1_neu' + (leicht ? '_mobil' : ''), 'MH').catch(e => console.warn('Neue Morgenbauten fehlen:', e));   // Kapelle, Wassermühle, Schmiede, Gewächshaus, Baumhaus, Riesenbaum, Ruinen, Markt, Garten, Stube
  kronen(); hakenlaternen(); laibung();
  await Promise.all([bild('assets/morgenhain/MH_Boden.jpg').then(t => { MH.boden = t; }), bild('assets/morgenhain/MH_Boden_Relief.jpg').then(t => { MH.relief = t; })]);
}
// Rinde legt ihren Texturstreifen gefaltet (hin und her) um den Stamm. Bei wenigen Ecken je Ring fielen Faltkanten zwischen zwei Ecken: beide hatten
// dieselbe Texturzeile, dazwischen verlief die Rinde zu waagerechten Schlieren. Hier bekommt jeder Ring gleich breite Bahnen, die an den Ecken falten.
const BAHNEN = [[0.2514, 0.3736, 0.3], [0.3756, 0.4212, 0.12]];   // Textur-Lage von … bis, Breite in Metern: Borke, Birke
function rinde(geo) {
  const A = geo.attributes.uv, I = geo.index?.array; if (!A || !I) return; const P = werte(geo.attributes.position), U = Float32Array.from(werte(A)), n = P.length / 3, par = Array.from({ length: n }, (_, i) => i), wurzel = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let t = 0; t < I.length; t += 3) { const a = wurzel(I[t]); par[wurzel(I[t + 1])] = a; par[wurzel(I[t + 2])] = a; }
  const teile = new Map(); for (let v = 0; v < n; v++) { const r = wurzel(v); if (!teile.has(r)) teile.set(r, new Map()); const k = Math.round(U[v * 2] * 2000), T = teile.get(r); if (!T.has(k)) T.set(k, []); T.get(k).push(v); }
  let neu = false; const p = (v, z) => z.fromArray(P, v * 3), q = V(), e1 = V(), e2 = V();
  for (const T of teile.values()) {
    const R = [...T].sort((a, b) => a[0] - b[0]).map(([, l]) => { const c = V(), orte = []; for (const v of l) if (!orte.some(o => o.distanceToSquared(p(v, q)) < 1e-6)) orte.push(p(v, V())); for (const o of orte) c.addScaledVector(o, 1 / orte.length); return { l, c, zahl: orte.length }; }).filter(r => r.zahl > 2);
    if (R.length < 2) continue; const bahn = BAHNEN.find(b => U[R[0].l[0] * 2 + 1] > b[0] - 0.001 && U[R[0].l[0] * 2 + 1] < b[1] + 0.001), zahl = R.map(r => r.zahl).sort((a, b) => a - b)[R.length >> 1]; if (!bahn) continue;
    const [lo, hi, breit] = bahn, W = Math.PI * 2 / zahl; let start = null, gut = true, weite = 0; const setz = [];
    R.forEach((r, i) => {
      const achse = V().subVectors(R[Math.min(R.length - 1, i + 1)].c, R[Math.max(0, i - 1)].c).normalize(); if (!start) { start = V(); let v0 = r.l[0]; for (const v of r.l) if (U[v * 2 + 1] < U[v0 * 2 + 1]) v0 = v; start.subVectors(p(v0, q), r.c); }
      e1.copy(start).addScaledVector(achse, -start.dot(achse)).normalize(); e2.crossVectors(achse, e1); const w = r.l.map(v => { p(v, q).sub(r.c); return Math.atan2(q.dot(e2), q.dot(e1)); });
      let s = 0, c = 0; for (const x of w) { s += Math.sin(x * zahl); c += Math.cos(x * zahl); } const ph = Math.atan2(s, c) / zahl; if (Math.hypot(s, c) / w.length < 0.7) gut = false;   // kein gleichmäßiger Ring
      r.l.forEach((v, j) => { setz.push([v, ((Math.round((w[j] - ph) / W) % zahl) + zahl) % zahl]); }); start.copy(e1).applyAxisAngle(achse, ph); weite += p(r.l[0], q).distanceTo(r.c) / R.length;
    });
    if (!gut) continue; const lage01 = [], um = Math.PI * weite;   // Texturzeile je Ecke im Ring, 0 … 1
    if (zahl % 2) { const auf = (zahl - 1) / 2, ab = zahl - auf, eine = Math.abs(um - breit) < Math.abs(W * weite - breit); for (let k = 0; k < zahl; k++) lage01.push(eine ? (k <= auf ? k / auf : 1 - (k - auf) / ab) : k === zahl - 1 ? 0.5 : k % 2); }   // ungerade: die letzte Bahn schließt mit halber Breite
    else { let m = 1; for (let k = 2; k <= zahl / 2; k++) if (zahl % k === 0 && (zahl / k) % 2 === 0 && Math.abs(k * W * weite - breit) < Math.abs(m * W * weite - breit)) m = k; for (let k = 0; k < zahl; k++) { const f = k / m % 2; lage01.push(f > 1 ? 2 - f : f); } }
    for (const [v, k] of setz) U[v * 2 + 1] = lo + (hi - lo) * lage01[k]; neu = true;
  }
  if (neu) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
}
// Moospolster auf Felsen sind eigene Schalen; nach dem Vereinfachen standen ihre Ränder wie Papier vom Stein ab (bei den großen Torfelsen handbreit).
// Alle Randecken wandern auf die nächste Steinfläche, einen Hauch darunter: das Polster schließt ab.
const MOOS = [0.4844, 0.5469];   // Textur-Lage des Moosstreifens
function moosrand(geo) {
  const I = geo.index?.array, A = geo.attributes.position; if (!I || !geo.attributes.uv) return; const P = Float32Array.from(werte(A)), U = werte(geo.attributes.uv), n = P.length / 3, moos = (v) => U[v * 2 + 1] > MOOS[0] && U[v * 2 + 1] < MOOS[1];
  const ort = new Map(), id = new Int32Array(n); for (let v = 0; v < n; v++) { const k = `${Math.round(P[v * 3] * 4000)},${Math.round(P[v * 3 + 1] * 4000)},${Math.round(P[v * 3 + 2] * 4000)}`; let o = ort.get(k); if (o === undefined) ort.set(k, o = ort.size); id[v] = o; }
  const kante = new Map(), stein = [], polster = [], q = V(), c = V(), b = V(), eck = (d) => new THREE.Triangle(...d.map(v => V().fromArray(P, v * 3)));
  for (let t = 0; t < I.length; t += 3) { const d = [I[t], I[t + 1], I[t + 2]]; if (!d.every(moos)) { stein.push(eck(d)); continue; } polster.push([eck(d), d.map(v => id[v])]); for (let e = 0; e < 3; e++) { const v = d[e], w = d[(e + 1) % 3], k = id[v] < id[w] ? id[v] * n + id[w] : id[w] * n + id[v]; if (kante.has(k)) kante.get(k).zahl++; else kante.set(k, { zahl: 1, v, w }); } }
  // Ecken benachbarter Stücke, die beim Vereinfachen auseinandergerutscht sind, wieder zusammenlegen (sonst reißt die Naht auf, sobald der Rand sinkt)
  const lose = new Map(); for (const { zahl, v, w } of kante.values()) if (zahl === 1) for (const x of [v, w]) lose.set(id[x], x); const L = [...lose], um = new Map(), D = 0.05 ** 2;
  L.forEach(([k, v], i) => { if (um.has(k)) return; q.fromArray(P, v * 3); for (let j = i + 1; j < L.length; j++) if (!um.has(L[j][0]) && b.fromArray(P, L[j][1] * 3).distanceToSquared(q) < D && !kante.has(k < L[j][0] ? k * n + L[j][0] : L[j][0] * n + k)) um.set(L[j][0], v); });
  if (um.size) { for (let v = 0; v < n; v++) { const z = um.get(id[v]); if (z === undefined || !moos(v)) continue; P.copyWithin(v * 3, z * 3, z * 3 + 3); id[v] = id[z]; }
    kante.clear(); polster.length = 0; for (let t = 0; t < I.length; t += 3) { const d = [I[t], I[t + 1], I[t + 2]]; if (!d.every(moos)) continue; polster.push([eck(d), d.map(v => id[v])]); for (let e = 0; e < 3; e++) { const v = d[e], w = d[(e + 1) % 3], k = id[v] < id[w] ? id[v] * n + id[w] : id[w] * n + id[v]; if (id[v] === id[w]) continue; if (kante.has(k)) kante.get(k).zahl++; else kante.set(k, { zahl: 1, v, w }); } } }
  // Naht zwischen zwei Moosstücken oder echter Rand? An einer Naht liegt neben der Kantenmitte gleich das nächste Stück
  const rand = new Set(); for (const { zahl, v, w } of kante.values()) { if (zahl > 1) continue; q.fromArray(P, v * 3); b.fromArray(P, w * 3); const nah = Math.min(0.03, q.distanceTo(b) * 0.3) ** 2; q.add(b).multiplyScalar(0.5); if (!polster.some(([T, e]) => !(e.includes(id[v]) && e.includes(id[w])) && T.closestPointToPoint(q, c).distanceToSquared(q) < nah)) { rand.add(id[v]); rand.add(id[w]); } }
  if (!rand.size || !stein.length) return;
  const ziel = new Map(); for (let v = 0; v < n; v++) { if (!rand.has(id[v]) || !moos(v)) continue; let z = ziel.get(id[v]); if (!z) { q.fromArray(P, v * 3); let w = Infinity; for (const T of stein) { const d = T.closestPointToPoint(q, c).distanceToSquared(q); if (d < w) { w = d; b.copy(c); } } w = Math.sqrt(w); z = w < 0.3 ? b.clone().addScaledVector(c.subVectors(b, q), w > 0.002 ? 0.008 / w : 0) : q.clone(); ziel.set(id[v], z); } z.toArray(P, v * 3); }
  // Winzige Moosreste, die ganz im Stein steckten (daher schwarz abgedunkelt), lägen jetzt als schwarze Fetzen auf der Flanke: auf einen Punkt zusammenziehen. Eckenzahl bleibt, alle Fernlisten gelten weiter
  const F = geo.attributes.color && werte(geo.attributes.color), fs = geo.attributes.color?.itemSize, par = new Map(), wurzel = (a) => { while (par.has(a)) a = par.get(a); return a; }; if (F) { for (const [, e] of polster) for (const k of [e[1], e[2]]) { const x = wurzel(e[0]), y = wurzel(k); if (x !== y) par.set(y, x); }
    const zahl = new Map(), ecken = new Map(); for (const [, e] of polster) { const k = wurzel(e[0]); zahl.set(k, (zahl.get(k) || 0) + 1); } for (let v = 0; v < n; v++) if (moos(v)) { const k = wurzel(id[v]); if (zahl.get(k) <= 12) { if (!ecken.has(k)) ecken.set(k, []); ecken.get(k).push(v); } }
    for (const l of ecken.values()) if (l.reduce((s, v) => s + Math.max(F[v * fs], F[v * fs + 1], F[v * fs + 2]), 0) / l.length < 0.2) for (const v of l) P.copyWithin(v * 3, l[0] * 3, l[0] * 3 + 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.computeBoundingBox(); geo.computeBoundingSphere();
}
// Diese Bausteine heißen in der Karte RW_… (Zuordnung in windhain.js), alle anderen wie im alten Bausatz
const RW = new Set('Amanita Birch Bloom Briar Cherry Crag Dead Fence Fern Fescue Flax FlaxGroup Flint Grass Hedge HouseA HouseB HouseC Lantern Menhir Moss Oak Path Pebble Pine Poppy PoppyGroup Reed Sedge Sign Slate Star StarGroup Stump Well Wheat'.split(' '));
export function tauscheMorgenhain() {
  if (!tauscheHD('MH', (kurz) => RW.has(kurz) ? 'RW_' + kurz : kurz)) return;
  const rinden = new Set(); for (const [n, e] of Object.entries(lib)) if (n.startsWith('MH_') && !e.rinde) { e.rinde = true; for (const p of e.parts) if (p.mat.name === 'MH_Rinde') rinden.add(p.geo); } for (const g of rinden) rinde(g);
  for (const n of ['Crag', 'Flint', 'Moss', 'Slate', 'Rock_Medium_2', 'Rock_Medium_4', 'Felsbrocken']) { const e = lib['MH_' + n]; if (!e || e.moos) continue; e.moos = true; for (const p of e.parts) if (p.mat.name === 'MH_Atlas') moosrand(p.geo); }
  for (const p of lib.MH_Trank?.parts || []) if (/Inhalt/.test(p.mat.name) && !p.bereit) { p.bereit = true; inhalt(p); }
  // Möbel in Häusern und Türmen: dieselben Stücke wie im Magierschloss
  for (const n of ['BedTwin1', 'NightstandShelf', 'Cabinet', 'Stool', 'TableLarge', 'Chair_1', 'BookStand', 'Barrel', 'CrateWooden', 'Cauldron', 'CageSmall', 'CandleStick', 'ColumnRound', 'ArchGothic', 'Banner_1', 'Banner_2', 'BookStack_1', 'Mug', 'Bottle_1']) if (lib['MO_' + n]) ersetze(n, lib['MO_' + n]);
  for (const n of ['Bookcase_2', 'CandleStickTriple']) if (lib['MO_' + n + '_hub']) ersetze(n, lib['MO_' + n + '_hub']);
}
fuerEbene(1, tauscheMorgenhain);

// ---- Gröbere Fassung eines Halms für die mittleren Entfernungen: dieselben Ecken, Dreiecke aus der bildgeprüften Liste der Stufe k. Name des Bausteins
export function grobHalm(n, k) {
  const name = n + '_halm' + k, e = lib[n]; if (!e || lib[name]?.von === e) return e ? name : n;
  const parts = e.parts.map(p => { const L = p.geo.userData.fern?.[k]; if (!L) return p; const g = new THREE.BufferGeometry(); for (const [a, w] of Object.entries(p.geo.attributes)) g.setAttribute(a, w); g.setIndex(new THREE.BufferAttribute(L, 1)); g.boundingBox = p.geo.boundingBox; g.boundingSphere = p.geo.boundingSphere; g.userData.shared = true; return { ...p, geo: g }; });
  lib[name] = { ...e, parts, von: e }; return name;
}

// ---- Bodenstruktur: Halme, Klee und Kiesel statt gemalter Krümel, mit Relief in der Nähe. In der Brille reicht es bis 13 m, dafür kommt vor den Füßen feines Korn dazu
export function wiesenboden(sh) {
  sh.uniforms.uDetail = { value: MH.boden }; if (MH.relief) sh.uniforms.uRelief = { value: MH.relief };
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDetail;' + (MH.relief ? ' uniform sampler2D uRelief;' : ''))
    .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= texture2D(uDetail, vMapUv * 113.0).rgb * 1.9 * (0.72 + 0.28 * texture2D(uDetail, vMapUv * 9.7).g * 1.9);');
  if (MH.relief) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float weg = length(vViewPosition), nah = 1.0 - smoothstep(${MH.leicht ? '5.0, 13.0' : '6.0, 26.0'}, weg); if (nah > 0.0) { vec2 rn = texture2D(uRelief, vMapUv * 113.0).xy * 2.0 - 1.0; normal = normalize(normal + (viewMatrix * vec4(rn.x, 0.0, -rn.y, 0.0)).xyz * 0.55 * nah);${MH.leicht ? KORN('texture2D(uDetail, vMapUv.yx * 409.0)') : ''} } }`);
}

// ---- Wolken: ein Netz, Licht und Schatten der Haufen stecken in den Ecken (der Himmel ist unbeleuchtet)
export function wolken(liste, sonne) {
  const netz = (g) => g.userData.fern?.[MH.leicht ? 1 : 0] || g.index.array;
  const L = liste.map(({ x, y, z, s, rot, art }) => ({ g: lib['MH_Wolke_' + (art % 4 + 1)].parts[0].geo, m: lage(x, y, z, rot, s) })); let n = 0, ni = 0; for (const { g } of L) { n += g.attributes.position.count; ni += netz(g).length; }
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint32Array(ni), v = V(), q = V(), so = sonne.clone().normalize(); let o = 0, k = 0;
  for (const { g, m } of L) { const p = werte(g.attributes.position), N = werte(g.attributes.normal), ns = g.attributes.normal.itemSize, F = g.attributes.color ? werte(g.attributes.color) : null, fs = g.attributes.color?.itemSize, c = g.attributes.position.count, J = netz(g);
    for (let i = 0; i < c; i++) { v.fromArray(p, i * 3).applyMatrix4(m).toArray(P, (o + i) * 3); q.fromArray(N, i * ns).transformDirection(m); const ao = F ? F[i * fs] : 1, l = 0.5 + 0.5 * q.dot(so), h = 0.5 + 0.5 * q.y, w = (0.66 + 0.24 * l + 0.14 * h) * (0.6 + 0.4 * ao); C[(o + i) * 3] = Math.min(1, w * 1.01); C[(o + i) * 3 + 1] = Math.min(1, w); C[(o + i) * 3 + 2] = Math.min(1, w * 0.985 + 0.02); }
    for (let i = 0; i < J.length; i++) I[k++] = J[i] + o; o += c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
}

// ---- Wäscheleine: Pfosten, Leine und Wäsche nach Platz verteilt; die Stücke schwingen im Vertex-Shader. ln: { ax, az, bx, bz }
const STUECKE = ['Hemd', 'Tuch_1', 'Hose', 'Socken', 'Kleid', 'Tuch_2', 'Decke', 'Tuch_3'];
export function waescheleinen(group, lines, H) {
  const B = new StaticBatch({ stufen: GRENZEN().fest });
  lines.forEach((ln, nr) => {
    const ya = H(ln.ax, ln.az), yb = H(ln.bx, ln.bz), a = V(ln.ax, ya + 2.05, ln.az), b = V(ln.bx, yb + 2.05, ln.bz), len = a.distanceTo(b), rot = Math.atan2(-(b.z - a.z), b.x - a.x), key = 'w' + nr;
    for (const [x, y, z] of [[ln.ax, ya, ln.az], [ln.bx, yb, ln.bz]]) B.add('MH_Waeschepfosten', lage(x, y - 0.05, z, rot), key);
    const mitte = a.clone().add(b).multiplyScalar(0.5), kipp = Math.asin((b.y - a.y) / len), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rot).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), kipp));
    B.add('MH_Leine', new THREE.Matrix4().compose(mitte, q, V(len / 4.2, 1, 1)), key);
    let t = 0.42, i = Math.floor(Math.abs(ln.ax * 7 + ln.az * 3)); const n0 = i;
    while (i < n0 + 8) { const name = 'MH_Waesche_' + STUECKE[i * 3 % 8], e = lib[name], w = e.box.max.x - e.box.min.x; i++; if (t + w > len - 0.35) continue; const k = (t + w / 2) / len; t += w + 0.1 + (i * 37 % 5) * 0.03; const p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * 0.12; B.add(name, lage(p.x, p.y, p.z, rot + (i % 2 ? 0 : Math.PI)), key); }
  });
  B.build(group);
}
export function kuerbisfeld(group, liste, H) {
  const B = new StaticBatch({ stufen: GRENZEN().klein, cell: 12 });
  liste.forEach((p, i) => B.add('MH_Kuerbis_' + (i * 5 % 3 + 1), lage(p.x, H(p.x, p.z) - 0.04, p.z, p.rot, V(p.s, p.s * (0.9 + (i % 3) * 0.08), p.s)))); B.build(group);
}
