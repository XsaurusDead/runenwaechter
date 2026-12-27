// Lädt die GLB-Kits und stellt Bausteine bereit: Einzelteile, zusammengefasste Geometrie, Instanzen, Kreaturen.
import { grobform } from './grobform.js';
import * as THREE from 'three';
import { still } from './scenegraph.js';
import { schwung } from './schwung.js';
import { ohneTextur, Zellwerk, Streuwerk, Stufenwerk } from './cells.js';
import { lader } from './lader.js';
import { hole } from './packung.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { moveInfo, moveGeo, moveMaterial } from './rfmove.js';
import { figurRueck, rohmass, fernRueck, weitRueck } from './figurrueck.js';

export const lib = {};        // Name -> { parts: [{ geo, mat }], box }
export const creatures = {};  // Schlüssel -> { scene, clips }
const loader = lader;
const matCache = new Map();

const TINT = {};
const ALPHA = /Leaves|Leaf|Grass|Flowers|Vine|Mushroom|Flag|Banner/i;

// Standard-Material -> günstiges Lambert-Material (für die Quest)
const gleiche = new Map();
// Kit-Materialien gehören allen Bausteinen gemeinsam. Wer eines umfärben will, nimmt eine eigene Kopie (samt Shader-Zusätzen).
export function eigenesMat(mat) { const m = mat.clone(); m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = mat.customProgramCacheKey; m.userData = { ...mat.userData, shared: false }; return m; }
export function toLambert(m, geo) {
  const key = m.uuid + (geo?.attributes.color ? 'c' : '') + (geo && !geo.attributes.normal ? 'f' : '');
  if (matCache.has(key)) return matCache.get(key);
  const p = { color: m.color?.clone() ?? new THREE.Color(0xffffff), map: m.map || null, name: m.name };
  if (m.map) { m.map.anisotropy = 8; }
  if (TINT[m.name]) p.color.set(TINT[m.name]);
  if (m.normalMap) { p.normalMap = m.normalMap; p.normalScale = m.normalScale.clone().multiplyScalar(0.9);   // Vorzeichen des Laders behalten (glTF: Grün zeigt im Bild nach oben), sonst liegt das Relief kopfüber im Licht
    m.normalMap.anisotropy = 4; } // Relief für Mauerwerk, Holz, Rinde, Fels
  if (m.flatShading || (geo && !geo.attributes.normal)) p.flatShading = true;
  if (m.emissiveMap && /^(AR\d|SM$|SB$|b\d|NH$|WS$|WK$|GW$|FN$|HG$|FS$|ZP$)/.test(m.name)) p.emissiveMap = m.emissiveMap;   // Glutbild der Kampfarenen (arenen.js) und der Bauten (bauten.js)
  const out = new THREE.MeshLambertMaterial(p);
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.01) { out.emissive.copy(m.emissive); out.emissiveIntensity = Math.min(1.5, m.emissiveIntensity ?? 1); }
  if (m.map && (m.transparent || m.alphaTest > 0 || ALPHA.test(m.name))) { out.alphaTest = 0.45; out.side = THREE.DoubleSide; }
  else if (m.transparent && m.opacity < 1) { out.transparent = true; out.opacity = m.opacity; out.depthWrite = false; }
  if (/RoundTiles|WoodTrim|Plaster|UnevenBrick|RockTrim/.test(m.name)) out.side = THREE.DoubleSide; // Dächer und Wände auch von innen sichtbar
  if (geo?.attributes.color && m.vertexColors) out.vertexColors = true;
  if (m.name === 'MI_WindowGlass') { out.color.set(0x9fc4d8); out.emissive.set(0x1a2a34); }
  out.userData.shared = true; // gehört zum Kit, wird beim Entsorgen einer Welt nicht freigegeben
  // Viele Einzeldateien bringen denselben Stoff mit (z. B. 14-mal „SG_Stein“): einer genügt, dann landen alle im selben Netz
  const sig = [out.name, out.color.getHexString(), out.map?.uuid, out.normalMap?.uuid, out.emissiveMap?.uuid, out.emissive.getHexString(), out.emissiveIntensity, out.alphaTest, out.side, out.transparent, out.opacity, out.vertexColors, out.flatShading].join('|');
  if (!gleiche.has(sig)) gleiche.set(sig, out);
  matCache.set(key, gleiche.get(sig));
  return gleiche.get(sig);
}

// ---------------------------------------------------------------- Farbe für Requisiten
// Die Requisiten-Pakete färben Glas, Papier, Bucheinbände und Metall erst im Material ihrer Ursprungs-Engine ein; im GLB kommen
// Tränke, Fläschchen, Schriftrollen, Bücher, Münzen, Kelche und Kerzenhalter deshalb fast weiß oder grau an. Hier bekommen sie
// Farbe: in die Eckfarben gerechnet, damit dafür kaum zusätzliche Materialien (und Zeichenaufrufe) nötig sind.
const col = (h) => new THREE.Color(h);
const LEATHER = [0xe0583c, 0x4a8ed0, 0x5cb86a, 0xb060c4, 0xf0b440, 0xa8683e, 0x40a4ac, 0xe86a84].map(col);
const GLASS = [0xe03a4c, 0x3a7ce8, 0x36c06a, 0xa05ae8, 0xe8a630, 0x2ebcd0].map(col);
const CORK = col(0xa87a4c);
// [Name, Teile (Materialname) oder null, Art]: flat = eine Farbe · split = [Anteil der Höhe, unten, oben] · inseln = jede
// zusammenhängende Form eine Farbe der Palette · flaschen = wie inseln, der Hals bleibt korkfarben
const TINTS = [
  [/^Potion_1$/, null, { split: [0.62, GLASS[0], CORK] }], [/^Potion_2$/, null, { split: [0.7, GLASS[1], CORK] }], [/^Potion_4$/, null, { split: [0.66, GLASS[2], CORK] }],
  [/^(SmallBottle|SmallBottles_\d|ShelfSmallBottles)$/, /Props/, { flaschen: [0.72, GLASS] }], [/^Bottle_1$/, null, { split: [0.8, col(0x4aa862), CORK] }],
  [/^Scroll_\d$/, /Page/, { flat: col(0xecd69a) }], [/^Scroll_\d$/, /Props/, { flat: col(0xb83232) }],
  [/^(BookGroup\w+|BookStack_\d|Book_\d)$/, null, { inseln: LEATHER }],
  [/^(Coin|CoinPile|CoinPile_\d|KeyGold)$/, null, { flat: col(0xffc83a) }], [/^Chalice$/, null, { flat: col(0xf4c648) }],
  [/^CandleStick/, /Metal/, { flat: col(0xdcaa4a) }], [/^CandleStick/, /Props/, { flat: col(0xf8ebc8) }], [/^Candle_\d$/, null, { flat: col(0xf6e6c0) }],
  [/^Chandelier/, /Metal/, { flat: col(0xcaa456) }], [/^Chandelier/, /Props/, { flat: col(0xf8ebc8) }],
  [/^Mug$/, /Metal/, { flat: col(0xd49060) }], [/^Vase_2$/, null, { flat: col(0x4f8cba) }], [/^(Vase_4|VaseRubble\w*)$/, null, { flat: col(0xc8703c) }],
];
const vcCache = new Map();
function vcMat(mat) { if (mat.vertexColors) return mat; let m = vcCache.get(mat.uuid); if (!m) { m = mat.clone(); m.vertexColors = true; m.name = mat.name + '_vc'; m.userData.shared = true; vcCache.set(mat.uuid, m); } return m; }
// zusammenhängende Formen eines Netzes (Ecken an gleicher Stelle zählen als verbunden): Nummer der Form je Ecke
function islands(geo) {
  const P = geo.attributes.position, n = P.count, par = new Int32Array(n).map((_, i) => i), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const seen = new Map(); for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 2000)},${Math.round(P.getY(i) * 2000)},${Math.round(P.getZ(i) * 2000)}`; const j = seen.get(k); if (j == null) seen.set(k, i); else par[find(i)] = find(j); }
  const I = geo.index, m = I ? I.count : n; for (let t = 0; t < m; t += 3) { const a = find(I ? I.getX(t) : t), b = find(I ? I.getX(t + 1) : t + 1), c = find(I ? I.getX(t + 2) : t + 2); par[b] = a; par[find(c)] = a; }
  const ids = new Map(), out = new Int32Array(n); for (let i = 0; i < n; i++) { const r = find(i); if (!ids.has(r)) ids.set(r, ids.size); out[i] = ids.get(r); } return out;
}
function tintModel(name, e) {
  let salt = 0; for (const ch of name) salt = (salt * 31 + ch.charCodeAt(0)) >>> 0;
  for (const [re, mre, how] of TINTS) {
    if (!re.test(name)) continue;
    for (const p of e.parts) {
      if (mre && !mre.test(p.mat.name)) continue;
      // Teile ohne Textur tragen ihre Farbe im Material: dort wird das Material selbst gefärbt
      if (!p.mat.map) { if (how.flat && mre) { p.mat = p.mat.clone(); p.mat.color.multiply(how.flat); p.mat.userData.shared = true; } continue; }
      const g = p.geo, P = g.attributes.position, n = P.count;
      if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      p.mat = vcMat(p.mat);
      const A = g.attributes.color, isl = how.inseln || how.flaschen ? islands(g) : null, y0 = e.box.min.y, h = Math.max(1e-4, e.box.max.y - e.box.min.y);
      // Flaschen: Höhe je Form messen (jede Flasche hat ihren eigenen Hals)
      let top = null, bot = null; if (how.flaschen) { top = new Map(); bot = new Map(); for (let i = 0; i < n; i++) { const k = isl[i], y = P.getY(i); top.set(k, Math.max(top.get(k) ?? -1e9, y)); bot.set(k, Math.min(bot.get(k) ?? 1e9, y)); } }
      for (let i = 0; i < n; i++) {
        let c;
        if (how.flat) c = how.flat;
        else if (how.split) c = (P.getY(i) - y0) / h < how.split[0] ? how.split[1] : how.split[2];
        else if (how.inseln) c = how.inseln[(isl[i] * 5 + salt) % how.inseln.length];
        else { const k = isl[i], f = (P.getY(i) - bot.get(k)) / Math.max(1e-4, top.get(k) - bot.get(k)); c = f < how.flaschen[0] ? how.flaschen[1][(k * 3 + salt) % how.flaschen[1].length] : CORK; }
        A.setXYZ(i, A.getX(i) * c.r, A.getY(i) * c.g, A.getZ(i) * c.b);
      }
      A.needsUpdate = true;
    }
  }
}

// Dasselbe Bild in mehreren Kits (Prüfsumme im Namen, siehe glb_teilen.mjs) nur einmal auf der Grafikkarte halten
const bilder = new Map();
function gleicheBilder(root) {
  root.traverse(o => { if (o.isMesh) for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap']) { const t = o.material[k]; if (!t || !/#\w{10}$/.test(t.name)) continue; const s = [t.name, t.wrapS, t.wrapT, t.minFilter, t.magFilter, t.colorSpace, t.channel].join('|'), a = bilder.get(s); if (!a) bilder.set(s, t); else if (a !== t) o.material[k] = a; } });
}

// Eckfarben der Kits kommen mit vier Werten (Deckkraft immer 1), zusammengefasste Netze haben drei. Beides an einem Stoff hieße zwei Shader-Programme
// und bei jedem Wechsel im Bild eine neue Suche danach. Drei Werte im Raster von vier: nichts wird kopiert, gleiches Bild.
function dreiFarben(geo) {
  const C = geo.attributes.color; if (!C || C.itemSize !== 4) return; const [A, st, of] = roh(C), n = C.count, eins = !C.normalized ? 1 : A instanceof Uint16Array ? 65535 : A instanceof Uint8Array ? 255 : 0;
  if (!eins) return; for (let i = 0; i < n; i++) if (A[i * st + of + 3] !== eins) return;
  if (A instanceof Float32Array) { const F = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) F[i * 3 + k] = A[i * st + of + k]; geo.setAttribute('color', new THREE.BufferAttribute(F, 3)); return; }
  geo.setAttribute('color', new THREE.InterleavedBufferAttribute(C.isInterleavedBufferAttribute ? C.data : new THREE.InterleavedBuffer(A, 4), 3, of, C.normalized));
}
const KUGELDAMPF = /_(Picknick|Mug|Teppich|Teeplatz|Teeservice|Pilzhaus|Blockhuette|Koboldtuer|Kohleofen|Kochtopf|Quelle|Weihrauch|Opfertisch|SarkophagOffen|Sandfall|Lagerfeuer)$/;   // ohne die festen Dampfkügelchen (dunst.js zeichnet weichen Rauch)
// Zwei Schichten eines Bausteins in derselben Ebene flimmern (Zelte, Borten auf Mauern, Bodenplatten): assets/entflimmern.bin (tools/assets/entflimmern.mjs) nennt je Teil
// die Ecken, die ein paar Millimeter nach außen rücken. Fernstufen und Rückseiten bauen auf denselben Ecken auf. Passt die Eckenzahl nicht mehr, bleibt das Teil, wie es ist.
let ENTFLIMMERN = null; const entflimmerListe = () => ENTFLIMMERN ||= hole('assets/entflimmern.bin').then(b => { const n = new DataView(b).getUint32(0, true), D = new Uint16Array(b, 4 + n), M = new Map(); for (const [k, name, i, e, ab, z] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) M.set(k + '|' + name + '|' + i, [e, D.subarray(ab, ab + z), D.subarray(ab + z, ab + z * 4)]); return M; }).catch(e => { console.warn('Liste gegen Flimmern fehlt', e); return new Map(); });
function entflimmere(L, geo) {
  const P = geo.attributes.position; if (!L || P.count !== L[0] || !((P.data || P).array instanceof Float32Array)) return; const [, I, V] = L, mm = (k) => (V[k] << 16 >> 16) / 1e5;
  for (let k = 0; k < I.length; k++) P.setXYZ(I[k], P.getX(I[k]) + mm(k * 3), P.getY(I[k]) + mm(k * 3 + 1), P.getZ(I[k]) + mm(k * 3 + 2));
}
export async function loadKit(url) {
  const [gltf, ruhig] = await Promise.all([loader.loadAsync(url), entflimmerListe()]), kitName = url.replace(/^assets\//, '').replace(/\.glb.*$/, ''); gleicheBilder(gltf.scene);
  gltf.scene.updateMatrixWorld(true);
  for (const top of gltf.scene.children) {
    const parts = [], luecken = [];   // luecken: Nummern weggelassener Teile, damit die Fernstufen weiter zum richtigen Teil finden
    const inv = new THREE.Matrix4().copy(top.matrixWorld).invert(); let stamm = top; while (stamm.children.length === 1 && !stamm.children[0].isMesh && stamm.children[0].children.length) stamm = stamm.children[0];   // manche Bausteine stecken in einer zweiten Hülle
    // Bewegte Teile (Raureif, Sonnengrab): Knoten mit extras.bewegung; ihr Umriss gilt für alle Netze darunter
    const movers = new Map(), moverOf = (o) => { for (let q = o; q && q !== top; q = q.parent) if (q.userData?.bewegung) return q; return null; };
    top.traverse(o => { if (!o.isMesh) return; const mv = moverOf(o); if (!mv) return; const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); g.computeBoundingBox(); const b = movers.get(mv) || new THREE.Box3(); b.union(g.boundingBox); movers.set(mv, b); g.dispose(); });
    top.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); geo.userData.shared = true; dreiFarben(geo); entflimmere(ruhig.get(kitName + '|' + top.name + '|' + (parts.length + luecken.length)), geo);
      const still = toLambert(o.material, geo), mv = moverOf(o);
      let ast = o; while (ast !== stamm && ast !== top && ast.parent !== stamm) ast = ast.parent;   // Name des Zweigs unter dem Baustein (Türflügel, Räder, …)
      if (mv && (mv.userData.bewegung === 'dampf' && KUGELDAMPF.test(top.name) || mv.name === 'DG_Sandfall_Teil10')) { luecken.push(parts.length + luecken.length); return; }
      if (mv) { const info = moveInfo(mv.name, mv.userData.bewegung, mv.userData.drehpunkt, movers.get(mv), mv.userData.mov); moveGeo(geo, info); parts.push({ geo, mat: moveMaterial(still), still, mov: info, node: mv.name }); }
      else parts.push({ geo, mat: still, ast: ast.name });
    });
    const box = new THREE.Box3();
    for (const p of parts) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    lib[top.name] = { parts, box }; if (luecken.length) lib[top.name].luecken = luecken; if (top.userData?.licht) lib[top.name].licht = top.userData.licht;   // Kerzen und Laternen: Punkte für den Lichthof
    tintModel(top.name, lib[top.name]);
  }
}

// Hüllkugel der Figuren: Vielfaches der Ruhehaltung, gemessen über alle Clips (fernster Punkt; meist Tod oder Aufstehen)
const GRIFF = { mumie: 2.8, geist: 2.6, kumpel: 2.4, frog: 2.3 };
export async function loadCreature(key, url) {
  const gltf = await loader.loadAsync(url); await figurRueck(gltf.scene, url);
  gltf.scene.traverse(o => {
    if (o.isMesh) {
      const src = o.material;
      const m = new THREE.MeshLambertMaterial({ color: src.color?.clone() ?? 0xffffff, map: src.map || null, name: src.name, flatShading: !o.geometry.attributes.normal });
      if (src.normalMap) { m.normalMap = src.normalMap; m.normalScale.copy(src.normalScale); }   // Fell, Rinde, Schuppen
      if (src.emissiveMap) { m.emissiveMap = src.emissiveMap; m.emissive.set(0xffffff); } // leuchtende Runen und Augen
      if (src.vertexColors) m.vertexColors = true;
      o.material = m; o.frustumCulled = false;
    }
  });
  // Mehrere Farb-Teile zu einem Mesh verschmelzen (Farbe pro Ecke): ein Zeichenaufruf pro Kreatur
  const skinned = []; gltf.scene.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  if (skinned.length > 1 && skinned.every(m => m.skeleton === skinned[0].skeleton && !m.material.map)) {
    const geos = skinned.map(m => {
      const g = m.geometry.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3), c = m.material.color;
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'skinIndex', 'skinWeight', 'color'].includes(k)) g.deleteAttribute(k);
      g.morphAttributes = {};
      return g;
    });
    const merged = mergeGeometries(geos, false);
    if (merged) {
      const first = skinned[0];
      const mesh = new THREE.SkinnedMesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: !merged.attributes.normal }));
      mesh.position.copy(first.position); mesh.quaternion.copy(first.quaternion); mesh.scale.copy(first.scale);
      first.parent.add(mesh); mesh.bind(first.skeleton, first.bindMatrix); mesh.frustumCulled = false;
      for (const m of skinned) m.parent.remove(m);
    }
  }
  flacheFigur(gltf.scene);
  const clips = {};
  for (const c of gltf.animations) clips[c.name.replace(/^.*\|/, '').replace(/^(Spider|Rat|Wasp|Snake|Frog)_/, '')] = c;
  const box = new THREE.Box3().setFromObject(gltf.scene);
  // Hüllkugel aus der Ruhehaltung, weit genug für alle Bewegungen: Wer hinter dem Rücken steht, wird nicht gezeichnet. Bosse nehmen view.js davon aus
  gltf.scene.traverse(o => { if (o.isSkinnedMesh && o.boundingBox) { o.boundingSphere = o.boundingBox.getBoundingSphere(new THREE.Sphere()); o.boundingSphere.radius *= GRIFF[key] || 2.1; o.frustumCulled = true; } });
  creatures[key] = { scene: gltf.scene, clips, box };
}

// Fernstufe für Figuren (tools/assets/figurstufe.mjs): Die kürzere Dreiecksliste hängt hinter der vollen im selben Netz, vor jedem Zeichnen
// wählt die Entfernung den Abschnitt. Alle Exemplare teilen sich das Netz, darum steht der Abschnitt danach wieder auf der vollen Liste.
// namen: Schlüssel in creatures -> Dateiname, ab: Entfernung in Metern
// Auf der Brille gibt es dazu eine Weitstufe mit wenigen hundert Dreiecken (…_weit.bin, tools/assets/figurweit.mjs): So stehen Gegner schon in der Ferne da, statt erst beim Näherkommen zu erscheinen
// Einträge der Weitliste mit einer sechsten Zahl sind Zusatzstufen ab dieser Entfernung (figurwahl.mjs). Es zählt nur, was leichter ist als die Stufe davor: Im Museum (ab = 6) entfällt so die Stufe ab 9 m
export async function figurStufen(url, namen, ab) {
  const lade = async (url) => { const b = await hole(url), n = new DataView(b).getUint32(0, true); return [new Uint16Array(b, 4 + n), JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))]; };
  const [[I, kopf], [I2, kopf2]] = await Promise.all([lade(url), WEIT.test(url) ? lade(url.replace('_fern', '_weit')).catch(e => { console.warn('Weitstufen der Figuren fehlen:', url, e); return [null, []]; }) : [null, []]]);
  for (const [key, datei] of Object.entries(namen)) creatures[key]?.scene.traverse(o => {
    const g = o.geometry, r = o.isMesh && !g.userData.figur && g.index && rohmass(g), such = (K) => K.find(k => k[0] === datei && k[1] === r[0] && k[2] === r[1]), q = r && such(kopf), w = r && such(kopf2.filter(k => !k[5])); if (!q) return;
    const K = fernRueck(g, I.subarray(q[3], q[3] + q[4])), M = w ? weitRueck(g, I2.subarray(w[3], w[3] + w[4])) : [], N = g.index.array, X = kopf2.filter(k => k[5] && k[0] === datei && k[1] === r[0] && k[2] === r[1]).map(k => [k[5], weitRueck(g, I2.subarray(k[3], k[3] + k[4]))]);
    let z = N.length; const L = [[ab, K], ...(M.length ? [[WEITAB, M]] : []), ...X].sort((a, b) => a[0] - b[0]).filter(e => e[1].length < z && (z = e[1].length)); if (!L.some(e => e[1] === K)) L.unshift([ab, K]);
    const J = new (g.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(N.length + K.length + M.length + X.reduce((s, x) => s + x[1].length, 0)), ort = new Map(); z = 0; for (const l of [N, K, M, ...X.map(x => x[1])]) { J.set(l, z); ort.set(l, z); z += l.length; } g.setIndex(new THREE.BufferAttribute(J, 1)); g.setDrawRange(0, N.length); g.userData.figur = [N.length, K.length, ab, M.length, L.map(([a, l]) => [a, ort.get(l), l.length])];
  });
}
const WEIT = /(morgenhain|reifkrone|duenenglanz|glutthron|lebenswelt)\/figuren_mobil_fern/, WEITAB = 55;
function figurVor(r, s, kamera, geo) {
  const L = geo.userData.figur[4], a = this.matrixWorld.elements, c = kamera.matrixWorld.elements, d = Math.hypot(a[12] - c[12], a[13] - c[13], a[14] - c[14]);
  let k = 0; while (k < L.length && d > L[k][0] - (k < (this.fern || 0) ? (L[k][0] > 30 ? 3 : 2) : 0)) k++; this.fern = k; if (k) geo.setDrawRange(L[k - 1][1], L[k - 1][2]);   // zurück erst 2 bis 3 m später, damit nichts flackert
}
function figurNach(r, s, kamera, geo) { if (this.fern) geo.setDrawRange(0, geo.userData.figur[0]); }

// Eigene Instanz einer Kreatur mit eigenem Skelett und eigenen (einfärbbaren) Materialien
export function spawnCreature(key) {
  const src = creatures[key];
  const root = SkeletonUtils.clone(src.scene);
  const mats = [];
  root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); src.stoff?.(o.material); mats.push(o.material); if (o.geometry.userData.figur) { o.onBeforeRender = figurVor; o.onAfterRender = figurNach; } } });
  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  for (const [n, c] of Object.entries(src.clips)) actions[n] = mixer.clipAction(c);
  root.userData.schwung = schwung(key, root, mixer, actions);   // Nachschwingen, Blick, Kurvenlage, Treffer (schwung.js)
  return { root, mixer, actions, mats, box: src.box };
}

// Animierte Einzelmodelle ohne Skelett (z. B. Eissperre mit Clip „Open“, Minentor mit „Break“): Knoten-Animationen bleiben
// erhalten, die Stoffe werden wie bei den Kits umgewandelt (Eckfarben, Leuchten). Jede Instanz bekommt ihren eigenen Mixer.
export const animated = {};
export async function loadAnimated(key, url) {
  const gltf = await loader.loadAsync(url);
  gltf.scene.traverse(o => { if (o.isMesh) { dreiFarben(o.geometry); o.material = toLambert(o.material, o.geometry); o.frustumCulled = !o.isSkinnedMesh; } });
  const clips = {}; for (const c of gltf.animations) clips[c.name] = c;
  animated[key] = { scene: gltf.scene, clips };
}
export function spawnAnimated(key) {
  const src = animated[key]; if (!src) return null;
  const root = src.scene.clone(true), mixer = new THREE.AnimationMixer(root), actions = {};
  for (const [n, c] of Object.entries(src.clips)) actions[n] = mixer.clipAction(c);
  // Bis ein Clip läuft, steht statt der vielen Einzelteile ein zusammengefasstes Netz da (Eissperre: 13 Aufrufe -> 1)
  const teile = [...root.children], je = new Map(); let gelenk = false; root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(); root.traverse(o => { if (o.isSkinnedMesh) gelenk = true; else if (o.isMesh && o.visible) { if (!je.has(o.material)) je.set(o.material, []); je.get(o.material).push({ geo: o.geometry, matrix: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); } });
  if (!gelenk && teile.length) {
    const ruhe = [...je].map(([mat, l]) => new THREE.Mesh(concat(l, mat, false), mat)), zeig = (ganz) => { for (const m of ruhe) m.visible = ganz; for (const o of teile) o.visible = !ganz; };
    for (const m of ruhe) root.add(m); zeig(true);
    for (const a of Object.values(actions)) { const play = a.play, stop = a.stop; a.play = function () { zeig(false); return play.call(this); }; a.stop = function () { zeig(true); return stop.call(this); }; }
  }
  return { root, mixer, actions };
}

// Einzelnes bewegliches Objekt aus einem Kit-Baustein
// opts.still: bewegte Teile stehen still (die Welt bewegt sie selbst, z. B. Geysirfontäne im Takt des Spiels); sie tragen dann userData.mov
export function instantiate(name, opts = {}) {
  const e = lib[name];
  if (!e) { console.warn('Baustein fehlt:', name); return new THREE.Group(); }
  const g = new THREE.Group(); g.name = name;
  for (const p of e.parts) { const m = new THREE.Mesh(p.geo, opts.still && p.still ? p.still : p.mat); if (p.mov) { m.userData.mov = p.mov; m.name = p.node; } g.add(m); }
  return g;
}

// ---------------------------------------------------------------- Detailstufen per Shader
// Blendet Geometrie abhängig vom Abstand ihres "Zentrums" (Standort der Pflanze) zur Kamera ein oder aus.
// mode 'near': sichtbar bis dist (schrumpft davor weich ein). mode 'far': sichtbar ab dist.
// Wind: Gras, Blumen und Laub wiegen sich leicht. WIND.value ist die laufende Zeit (setzt die Welt jedes Bild).
export const WIND = { value: 0 };
// Laubfarbe: 0 = Sommer, 1 = Herbst (Kronen werden orange, rot, gelb; Gras strohig). Gilt für alle Pflanzen mit Wind-Shader.
export const FOLIAGE = { value: 0 };
const FOL_FRAG = (tree) => `#include <color_fragment>
  if (uFol > 0.001) { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.55, 0.15)); float gr = clamp((c.g - max(c.r, c.b)) * 4.0, 0.0, 1.0);
    vec3 au = vFolH < 0.33 ? vec3(0.92, 0.36, 0.08) : vFolH < 0.66 ? vec3(0.98, 0.66, 0.16) : vec3(0.72, 0.16, 0.08);
    ${tree ? 'float bl = clamp((c.b - max(c.r, c.g)) * 4.0, 0.0, 1.0); diffuseColor.rgb = mix(mix(c, au * (0.55 + l * 1.4), gr * uFol), vec3(0.62, 0.2, 0.66) * (0.5 + l * 2.2), bl * uFol * 0.85);' : 'diffuseColor.rgb = mix(c, vec3(0.78, 0.66, 0.3) * (0.5 + l * 1.3), gr * uFol * 0.55);'} }`;
// Frost (Eisebene): 0 = aus, 1 = Schnee auf allen Oberseiten, kalter Farbton, Glut wird zu eisblauem Leuchten.
// Wirkt in allen Pflanzen-, Detailstufen- und Frost-Materialien; jede Welt setzt den Wert (nur die Eisebene auf 1).
export const FROST = { value: 0 };
const frostK = (name = '', ud = {}) => ud.frost ?? (/Leaves_|Leaf|Needle|Crown/i.test(name) ? [0.3, 1.0] : /Bark|Trunk|Wood|Holz/i.test(name) ? [0.25, 0.75] : /Grass|Flower|Wheat|Fern/i.test(name) ? [0.55, 0.5] : [0.5, 1.0]);
export function addFrost(sh, k = [0.5, 1]) {
  sh.uniforms.uFrost = FROST;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFrN; varying vec3 vFrP;')
    .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vFrN = (vec4(transformedNormal, 0.0) * viewMatrix).xyz;')
    .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
    vFrP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vFrP = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFrost; varying vec3 vFrN; varying vec3 vFrP;')
    .replace('#include <emissivemap_fragment>', `if (uFrost > 0.001) {
    #ifdef FLAT_SHADED
      vec3 frN = normalize(cross(dFdx(vFrP), dFdy(vFrP)));
    #else
      vec3 frN = normalize(vFrN);
    #endif
    vec3 fc = diffuseColor.rgb; float fl = dot(fc, vec3(0.3, 0.55, 0.15));
    fc = mix(fc, vec3(0.6, 0.74, 0.92) * (0.4 + fl * 1.4), uFrost * ${k[0].toFixed(3)});
    float fn = fract(sin(dot(floor(vFrP.xz * 2.3 + vFrP.y * 0.7), vec2(12.9898, 78.233))) * 43758.5453);
    float fs = smoothstep(0.32 + fn * 0.22, 0.7 + fn * 0.12, frN.y) * uFrost * ${k[1].toFixed(3)};
    diffuseColor.rgb = mix(fc, vec3(0.9, 0.95, 1.0), fs);
  }
  #include <emissivemap_fragment>
  if (uFrost > 0.001) totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0.32, 0.74, 1.0) * dot(totalEmissiveRadiance, vec3(0.45, 0.4, 0.15)) * 1.5, uFrost);`);
}
const frostCache = new Map();
// Schlichtes Material mit Frost (für feste Bausteine der Eisebene)
export function frostMaterial(mat) {
  if (/^R[FK]_/.test(mat.name)) return mat;   // Raureif bringt Schnee, Eis und warme Flammen selbst mit
  if (frostCache.has(mat.uuid)) return frostCache.get(mat.uuid);
  const m = mat.clone(), k = frostK(mat.name, mat.userData), prev = mat.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(m, sh, r); addFrost(sh, k); };
  m.customProgramCacheKey = () => 'frost' + k.join(',') + (mat.customProgramCacheKey?.() || '');
  m.userData.shared = true; frostCache.set(mat.uuid, m); return m;
}
const SWAY = /Grass|Flowers|Leaves|Leaf|Wheat/i;
const windCache = new Map();
export function windMaterial(mat) {
  if (!SWAY.test(mat.name)) return mat;
  if (windCache.has(mat.uuid)) return windCache.get(mat.uuid);
  const m = mat.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = WIND; sh.uniforms.uFol = FOLIAGE;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFol; varying float vFolH;').replace('#include <color_fragment>', FOL_FRAG(/Leaves_|Leaf/.test(mat.name)));
    addFrost(sh, frostK(mat.name, mat.userData));
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind; varying float vFolH;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFolH = 0.5;
        #ifdef USE_INSTANCING
          vec3 wC = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float wH = max(0.0, transformed.y - 0.8), wP = wC.x * 0.35 + wC.z * 0.27; vFolH = fract(sin(dot(wC.xz, vec2(12.9898, 78.233))) * 43758.5453);
          transformed.x += sin(uWind * 1.3 + wP + transformed.y * 0.5) * 0.022 * wH; transformed.z += cos(uWind * 1.05 + wP * 1.3 + transformed.y * 0.4) * 0.016 * wH;
        #endif`);
  };
  m.customProgramCacheKey = () => 'wind' + frostK(mat.name, mat.userData).join(',');
  m.userData.shared = true;
  windCache.set(mat.uuid, m);
  return m;
}
const lodCache = new Map();
export function lodMaterial(mat, mode, dist, instanced) {
  const key = mat.uuid + mode + dist + (instanced ? 'i' : 'm');
  if (lodCache.has(key)) return lodCache.get(key);
  const m = mat.clone(), sway = SWAY.test(mat.name), band = mode === 'band' || mode === 'zone' || mode === 'auslauf', tree = /Leaves_|Leaf/.test(mat.name), prev = mat.onBeforeCompile, rf = /^R[FK]_/.test(mat.name);   // Baumkronen wiegen sich sanfter als Gras
  m.onBeforeCompile = (sh, r) => {
    if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(m, sh, r);
    sh.uniforms.uLod = { value: band ? dist[1] : dist }; sh.uniforms.uLod0 = { value: band ? dist[0] : 0 }; sh.uniforms.uWind = WIND; sh.uniforms.uFol = FOLIAGE;
    if (sway) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFol; varying float vFolH;').replace('#include <color_fragment>', FOL_FRAG(tree));
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uLod; uniform float uLod0; uniform float uWind;${sway ? ' varying float vFolH;' : ''}\n${instanced ? '' : 'attribute vec3 center;'}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${instanced
          ? 'vec3 lodC = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;'
          : 'vec3 lodC = (modelMatrix * vec4(center, 1.0)).xyz;'}
        float lodD = distance(lodC.xz, cameraPosition.xz);${sway ? ' vFolH = fract(sin(dot(lodC.xz, vec2(12.9898, 78.233))) * 43758.5453);' : ''}
        float lodK = ${mode === 'near' ? '1.0 - smoothstep(uLod - 6.0, uLod, lodD)' : mode === 'cut' ? 'step(lodD, uLod)' : mode === 'zone' ? '(1.0 - step(lodD, uLod0)) * step(lodD, uLod)' : mode === 'auslauf' ? '(1.0 - step(lodD, uLod0)) * (1.0 - smoothstep(uLod - 6.0, uLod, lodD))' : band ? 'smoothstep(uLod0 - 6.0, uLod0, lodD) * (1.0 - smoothstep(uLod - 8.0, uLod, lodD))' : 'step(uLod, lodD)'};
        ${instanced && sway && !tree ? 'float wH = max(0.0, transformed.y), wP = lodC.x * 0.6 + lodC.z * 0.5; transformed.x += sin(uWind * 1.7 + wP) * 0.07 * wH; transformed.z += cos(uWind * 1.4 + wP * 1.2) * 0.05 * wH;' : ''}
        ${instanced && tree ? 'float wH = max(0.0, transformed.y - 0.8), wP = lodC.x * 0.35 + lodC.z * 0.27; transformed.x += sin(uWind * 1.3 + wP + transformed.y * 0.5) * 0.022 * wH; transformed.z += cos(uWind * 1.05 + wP * 1.3 + transformed.y * 0.4) * 0.016 * wH;' : ''}
        ${instanced ? 'transformed *= lodK;' : 'transformed = center + (transformed - center) * lodK;'}
        ${!instanced && sway && !tree ? 'float wH = max(0.0, transformed.y - center.y), wP = center.x * 0.6 + center.z * 0.5; transformed.x += sin(uWind * 1.7 + wP) * 0.07 * wH; transformed.z += cos(uWind * 1.4 + wP * 1.2) * 0.05 * wH;' : ''}
        ${!instanced && tree ? 'float wY = transformed.y - center.y, wH = max(0.0, wY - 0.8), wP = center.x * 0.35 + center.z * 0.27; transformed.x += sin(uWind * 1.3 + wP + wY * 0.5) * 0.022 * wH; transformed.z += cos(uWind * 1.05 + wP * 1.3 + wY * 0.4) * 0.016 * wH;' : ''}`);
    if (!rf) addFrost(sh, frostK(mat.name, mat.userData));
  };
  m.customProgramCacheKey = () => 'lod' + mode + (instanced ? 'i' : 'm') + (sway ? 'w' : '') + (tree ? 't' : '') + (rf ? 'rf' : frostK(mat.name, mat.userData).join(',')) + (mat.customProgramCacheKey?.() || '');
  m.userData.shared = true;
  lodCache.set(key, m);
  return m;
}

// ---------------------------------------------------------------- Flache Bausteine ohne Ballast
// Raureif, Sonnengrab und die anderen Farb-Kits sind durchweg flach schattiert: Jede Dreiecksecke bringt ihre eigene Normale mit, obwohl der
// Shader sie aus der Fläche selbst bestimmen kann (flatShading). Ohne Normalen lassen sich gleiche Ecken teilen: ein Drittel weniger Ecken,
// halb so viele Daten je Ecke. schlicht(geo, mat) liefert diese Fassung (einmal je Baustein berechnet) oder unverändert, was nicht passt.
const flachMats = new Map();
function flachMat(mat) { let m = flachMats.get(mat.uuid); if (!m) { m = eigenesMat(mat); m.flatShading = true; m.userData.shared = true; flachMats.set(mat.uuid, m); } return m; }
// Rohdaten eines Merkmals: [Feld, Schrittweite, Versatz]
const roh = (a) => a.isInterleavedBufferAttribute ? [a.data.array, a.data.stride, a.offset] : [a.array, a.itemSize, 0];
function istFlach(geo) {
  const G = geo.attributes, I = geo.index?.array; if (!G.normal || !(roh(G.position)[0] instanceof Float32Array)) return false; const [P, ps, po] = roh(G.position), N = werte(G.normal), s = G.normal.itemSize, n = I ? I.length : G.position.count;
  for (let t = 0; t < n; t += 3) {
    const i = I ? I[t] : t, j = I ? I[t + 1] : t + 1, k = I ? I[t + 2] : t + 2, a = i * ps + po, b = j * ps + po, c = k * ps + po, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) * 0.99; if (l < 1e-9) continue;
    for (const q of [i * s, j * s, k * s]) if (x * N[q] + y * N[q + 1] + z * N[q + 2] < l) return false;
  }
  return true;
}
// Gleiche Ecken (in allen Merkmalen außer den weggelassenen) nur einmal speichern. Bewegungsdaten (rf…) sind je Teil gleich, sie zählen nicht mit
function geteilt(geo, ohne) {
  const G = geo.attributes, n = G.position.count, keys = Object.keys(G).filter(k => !ohne.includes(k)), hk = keys.filter(k => !k.startsWith('rf')).map(k => [...roh(G[k]), G[k].itemSize]), w = hk.reduce((s, q) => s + q[3], 0), W = new Float32Array(n * w);
  { let o = 0; for (const [A, st, of, sz] of hk) { for (let i = 0; i < n; i++) for (let e = 0; e < sz; e++) W[i * w + o + e] = A[i * st + of + e] + 0; o += sz; } }
  const U = new Uint32Array(W.buffer); let g = 16; while (g < n * 2) g *= 2; const T = new Int32Array(g).fill(-1), neu = new Uint32Array(n), alt = [];
  for (let i = 0; i < n; i++) { const o = i * w; let h = 0x9e3779b9; for (let k = 0; k < w; k++) { h = Math.imul(h ^ U[o + k], 0x85ebca6b); h ^= h >>> 15; } h &= g - 1;
    for (;;) { const j = T[h]; if (j < 0) { T[h] = alt.length; neu[i] = alt.length; alt.push(i); break; } const q = alt[j] * w; let gl = true; for (let k = 0; k < w; k++) if (U[o + k] !== U[q + k]) { gl = false; break; } if (gl) { neu[i] = j; break; } h = (h + 1) & (g - 1); } }
  const out = new THREE.BufferGeometry(); for (const k of keys) { const a = G[k], [R, st, of] = roh(a), s = a.itemSize, A = new R.constructor(alt.length * s); for (let i = 0; i < alt.length; i++) for (let e = 0; e < s; e++) A[i * s + e] = R[alt[i] * st + of + e]; out.setAttribute(k, new THREE.BufferAttribute(A, s, a.normalized)); }
  const I = geo.index?.array, m = I ? I.length : n, J = new (alt.length > 65535 ? Uint32Array : Uint16Array)(m); for (let i = 0; i < m; i++) J[i] = neu[I ? I[i] : i]; out.setIndex(new THREE.BufferAttribute(J, 1));
  out.boundingBox = geo.boundingBox?.clone() || null; out.userData = { ...geo.userData }; delete out.userData.flach; delete out.userData.abschnitte;
  const um = (l) => { const N = new J.constructor(l.length); for (let i = 0; i < l.length; i++) N[i] = neu[l[i]]; return N; }, u = out.userData; if (u.fern) u.fern = u.fern.map(l => l && um(l)); for (const k of ['weit', 'horizont', 'vor']) if (u[k]) u[k] = um(u[k]);   // Fernstufen zählen auf den alten Ecken: umschreiben, sonst reißen Dreiecke quer durch die Welt
  return out;
}
// Figuren (Gegner, Tiere, Magier): Jede Ecke wird im Shader über die Knochen bewegt, geteilte Ecken sparen dort am meisten
export function flacheFigur(root) {
  const da = new Map(); root.traverse(o => {
    const g = o.geometry, m = o.material; if (!o.isMesh || Array.isArray(m) || !m.isMeshLambertMaterial || m.normalMap || Object.keys(g.morphAttributes).length) return;
    if (!da.has(g)) da.set(g, istFlach(g) ? geteilt(g, m.map || m.emissiveMap ? ['normal', 'tangent'] : ['normal', 'tangent', 'uv']) : null); if (da.get(g)) { o.geometry = da.get(g); m.flatShading = true; }
  });
}
export function schlicht(geo, mat) {
  if (!geo.userData.shared || !mat.isMeshLambertMaterial || mat.map || mat.normalMap || mat.flatShading) return [geo, mat];
  const v = geo.attributes.color?.version ?? 0; let f = geo.userData.flach; if (!f || f.v !== v) f = geo.userData.flach = { v, geo: istFlach(geo) ? geteilt(geo, ['normal', 'uv']) : null };
  return f.geo ? [f.geo, flachMat(mat)] : [geo, mat];
}

// ---------------------------------------------------------------- Geometrie zusammenfassen (mit Index)
// Merkmal als einfaches Fließkommafeld. Die Kits liegen gepackt vor, umgerechnet wird einmal je Baustein
let WERTE = new WeakMap();
const fassung = (a) => a.isInterleavedBufferAttribute ? a.data.version : a.version;
export function werte(a) {
  if (!a.isInterleavedBufferAttribute && a.array instanceof Float32Array) return a.array;
  let w = WERTE.get(a); if (w && w.v === fassung(a)) return w.f;
  const n = a.count, s = a.itemSize, f = new Float32Array(n * s), [A, st, of] = roh(a), k = !a.normalized ? 1 : A instanceof Int8Array ? 1 / 127 : A instanceof Uint8Array ? 1 / 255 : A instanceof Int16Array ? 1 / 32767 : A instanceof Uint16Array ? 1 / 65535 : 1;
  for (let i = 0; i < n; i++) for (let e = 0; e < s; e++) f[i * s + e] = Math.max(-1e30, A[i * st + of + e] * k);
  WERTE.set(a, { v: fassung(a), f }); return f;
}
// Nach dem Weltbau: die entpackten Kopien wieder freigeben (einige MB je Ebene)
export const werteWeg = () => { WERTE = new WeakMap(); for (const g of GETEILT.splice(0)) delete g.userData.abschnitte; };
// Liegen alle Farben zwischen 0 und 1? Dann genügen 16 Bit je Kanal
const FARBEN = new WeakMap();
function farbeOk(a) { let w = FARBEN.get(a); if (!w || w.v !== fassung(a)) { const f = werte(a); let ok = true; for (let i = 0; i < f.length; i++) if (!(f[i] >= 0 && f[i] <= 1)) { ok = false; break; } FARBEN.set(a, w = { v: fassung(a), ok }); } return w.ok; }

// list: [{ geo, matrix, teil, farbe, ohneFarbe }] – farbe: Faktor auf die Eckfarben, ohneFarbe: Eckfarben des Bausteins nicht benutzen. Schreibt gleich in die schlanke Form (siehe schlank() in cells.js); teil.box wächst um jeden Baustein mit
const WEISS = [1, 1, 1];
// Dreiecksliste eines Teils auf Fernstufe k (0, 1: Fernstufen, 2: Weitstufe, 3: Horizont); nichts = seine gewöhnliche
// grob: [Rasterweite der Weitstufe, der Horizontstufe] in Metern, siehe grobform.js
const fernliste = (geo, fern, k, grob) => { const I = k > 1 ? (k > 3 && geo.userData.umriss) || (k > 2 && geo.userData.horizont) || geo.userData.weit || fern?.[1] : fern?.[k], c = k > 1 && grob ? grob[k - 2] : 0; return c && geo.index ? grobform(geo, I || geo.index.array, c) : I; };
const fernzahl = ({ geo, fern, st = 63 }, k, grob) => st & 2 << k ? (fernliste(geo, fern, k, grob) || geo.index?.array)?.length ?? geo.attributes.position.count : 0;
// list.fern: [erste, letzte + 1] der Fernstufen mit eigener Liste
function concat(list, mat, withCenter) {
  let nv = 0, ni = 0, hatN = false, hatU = false, okC = true; const withColor = !!mat.vertexColors;
  for (const { geo, ohneFarbe, st } of list) { const G = geo.attributes; nv += G.position.count; if ((st ?? 7) & 1) ni += geo.index ? geo.index.count : G.position.count; if (G.normal) hatN = true; if (G.uv) hatU = true; if (withColor && G.color && !ohneFarbe && okC) okC = farbeOk(G.color); }
  const pos = new Float32Array(nv * 3), nor = hatN ? new Int8Array(nv * 4) : null, uv = hatU && !ohneTextur(mat) ? new Float32Array(nv * 2) : null, cs = okC ? 4 : 3;
  const col = !withColor ? null : okC ? new Uint16Array(nv * 4) : new Float32Array(nv * 3), cen = withCenter ? new Float32Array(nv * 3) : null;
  const mv = list[0]?.geo.attributes.rfPiv ? { rfPiv: new Float32Array(nv * 3), rfA: new Uint16Array(nv * 4), rfB: new Uint16Array(nv * 4), rfC: new Uint16Array(nv * 4), rfD: new Uint16Array(nv * 4) } : null;
  const ms = new THREE.Vector3(), mq = new THREE.Quaternion(), mp = new THREE.Vector3(), halb = THREE.DataUtils.toHalfFloat;
  const nf = [0, 0, 0, 0, 0]; if (list.fern) for (const q of list) for (let k = list.fern[0]; k < list.fern[1]; k++) nf[k] += fernzahl(q, k, list.grob);   // Fernstufen: dieselben Ecken, weniger Dreiecke, hinter allen nahen
  const idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni + nf[0] + nf[1] + nf[2] + nf[3] + nf[4]);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), alle = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  let vo = 0, io = 0; const fo = [ni, ni + nf[0], ni + nf[0] + nf[1], ni + nf[0] + nf[1] + nf[2], ni + nf[0] + nf[1] + nf[2] + nf[3]];
  for (const { geo, matrix, teil, farbe, ohneFarbe, fern, st = 63 } of list) {
    const G = geo.attributes, c = G.position.count, P = werte(G.position), ps = G.position.itemSize, N = nor && G.normal ? werte(G.normal) : null, ns = G.normal?.itemSize, U = uv && G.uv ? werte(G.uv) : null, us = G.uv?.itemSize, C = col && G.color && !ohneFarbe ? werte(G.color) : null, fs = G.color?.itemSize, e = matrix.elements;
    if (mv) {
      // Drehpunkt und Achse in Weltlage, Maßstab für Wege und Höhen. Die Werte sind je Teil gleich: nur bei einem Wechsel neu rechnen
      matrix.decompose(mp, mq, ms); const sc = Math.max(ms.x, ms.y, ms.z), V = werte(G.rfPiv), F = ['rfA', 'rfB', 'rfC', 'rfD'].map(k => werte(G[k])), Z = [mv.rfA, mv.rfB, mv.rfC, mv.rfD];
      for (let i = 0; i < c; i++) {
        const o = (vo + i) * 3, q = (vo + i) * 4; if (i && V[i * 3] === V[i * 3 - 3] && V[i * 3 + 1] === V[i * 3 - 2] && V[i * 3 + 2] === V[i * 3 - 1]) { mv.rfPiv[o] = mv.rfPiv[o - 3]; mv.rfPiv[o + 1] = mv.rfPiv[o - 2]; mv.rfPiv[o + 2] = mv.rfPiv[o - 1]; } else { v.fromArray(V, i * 3).applyMatrix4(matrix); mv.rfPiv[o] = v.x; mv.rfPiv[o + 1] = v.y; mv.rfPiv[o + 2] = v.z; }
        for (let k = 0; k < 4; k++) { const A = F[k], B = Z[k], a = i * 4; if (i && A[a] === A[a - 4] && A[a + 1] === A[a - 3] && A[a + 2] === A[a - 2] && A[a + 3] === A[a - 1]) { B[q] = B[q - 4]; B[q + 1] = B[q - 3]; B[q + 2] = B[q - 2]; B[q + 3] = B[q - 1]; continue; }
          v.fromArray(A, a); if (k === 0) v.applyQuaternion(mq); B[q] = halb(v.x); B[q + 1] = halb(v.y); B[q + 2] = halb(v.z); B[q + 3] = halb(A[a + 3] * (k === 3 ? sc : 1)); }
      }
    }
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    { const a = e[0], b = e[1], d = e[2], f = e[4], g = e[5], h = e[6], l = e[8], m = e[9], n = e[10], r = e[12], s = e[13], w = e[14];
      for (let i = 0, p = 0, o = vo * 3; i < c; i++, p += ps, o += 3) { const X = P[p], Y = P[p + 1], Z = P[p + 2], x = a * X + f * Y + l * Z + r, y = b * X + g * Y + m * Z + s, z = d * X + h * Y + n * Z + w; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } }
    if (N) { const q = nm.getNormalMatrix(matrix).elements; for (let i = 0, p = 0, o = vo * 4; i < c; i++, p += ns, o += 4) { const X = N[p], Y = N[p + 1], Z = N[p + 2], x = q[0] * X + q[3] * Y + q[6] * Z, y = q[1] * X + q[4] * Y + q[7] * Z, z = q[2] * X + q[5] * Y + q[8] * Z, k = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); nor[o] = Math.round(x * k); nor[o + 1] = Math.round(y * k); nor[o + 2] = Math.round(z * k); } }
    if (U) for (let i = 0, p = 0, o = vo * 2; i < c; i++, p += us, o += 2) { uv[o] = U[p]; uv[o + 1] = U[p + 1]; }
    if (col) { const w = okC ? 65535 : 1, r = okC ? 0.5 : 0; const [fr, fg, fb] = farbe || WEISS; if (!C && !farbe) col.fill(w, vo * cs, (vo + c) * cs); else if (!C) { const R = fr * w + r, S = fg * w + r, T = fb * w + r; for (let i = 0, o = vo * cs; i < c; i++, o += cs) { col[o] = R; col[o + 1] = S; col[o + 2] = T; if (cs === 4) col[o + 3] = 65535; } } else for (let i = 0, p = 0, o = vo * cs; i < c; i++, p += fs, o += cs) { col[o] = C[p] * fr * w + r; col[o + 1] = C[p + 1] * fg * w + r; col[o + 2] = C[p + 2] * fb * w + r; if (cs === 4) col[o + 3] = 65535; } }
    if (cen) { for (let i = 0, o = vo * 3; i < c; i++, o += 3) { cen[o] = e[12]; cen[o + 1] = e[13]; cen[o + 2] = e[14]; } x0 = Math.min(x0, e[12]); x1 = Math.max(x1, e[12]); z0 = Math.min(z0, e[14]); z1 = Math.max(z1, e[14]); }
    if (c) for (const B of [alle, teil?.box]) if (B) { B[0] = Math.min(B[0], x0); B[1] = Math.min(B[1], y0); B[2] = Math.min(B[2], z0); B[3] = Math.max(B[3], x1); B[4] = Math.max(B[4], y1); B[5] = Math.max(B[5], z1); }
    if (list.fern) for (let k = list.fern[0]; k < list.fern[1]; k++) { if (!(st & 2 << k)) continue; const I = fernliste(geo, fern, k, list.grob) || geo.index?.array, l = I ? I.length : c, o = fo[k]; for (let i = 0; i < l; i++) idx[o + i] = (I ? I[i] : i) + vo; fo[k] += l; }
    if (!(st & 1)) { vo += c; continue; }
    if (geo.index) { const I = geo.index.array; for (let i = 0; i < I.length; i++) idx[io + i] = I[i] + vo; io += I.length; }
    else { for (let i = 0; i < c; i++) idx[io + i] = vo + i; io += c; }
    vo += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (nor) out.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', okC ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(col, 4), 3, 0, true) : new THREE.BufferAttribute(col, 3));
  if (cen) out.setAttribute('center', new THREE.BufferAttribute(cen, 3));
  if (mv) for (const [k, a] of Object.entries(mv)) out.setAttribute(k, k === 'rfPiv' ? new THREE.BufferAttribute(a, 3) : new THREE.Float16BufferAttribute(a, 4));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.boundingBox = new THREE.Box3(); if (nv) { out.boundingBox.min.fromArray(alle); out.boundingBox.max.fromArray(alle, 3); } out.boundingSphere = out.boundingBox.getBoundingSphere(new THREE.Sphere());
  return out;
}

// Viele feste Bausteine -> ein Netz je Material, darin nach Zellen sortiert (siehe cells.js).
// chunk ist der Name der Zelle: kleine Zellen lassen mehr weg, was außerhalb des Blickfelds liegt. opts.range: Sichtweite in Metern,
// opts.cell: Zellen zusätzlich automatisch nach Lage in Felder dieser Größe teilen (mit opts.stufen höchstens FEINZELLE),
// opts.frei: Zellen (Regex), die eigene Netze behalten sollen (build gibt sie als { key, group } zurück).
const MITTE = new THREE.Vector3();
// Fernstufen schalten nach dem Rand der Zelle: In großen Zellen (ein Haus samt Hof, 22-m-Felder) blieb alles fein, solange nur eine Ecke nah war. Netze mit Fernstufen
// teilen deshalb immer in Felder von höchstens 4 m; Zeichenaufrufe kostet das keine, weil jedes Netz seine Zellen in einem Aufruf zeichnet (cells.js).
const FEINZELLE = 4;
// Große Bausteine (Palast, Garten, Kathedrale, Arenator) liegen in einem Stück vor und blieben überall fein, solange nur eine Ecke nah war; auch was hinter dem Rücken lag, wurde mitgezeichnet. Sie werden deshalb
// beim Weltbau in Abschnitte geteilt, jeder mit eigener Zelle. Geteilt wird nur zwischen losen Stücken: zusammenhängende Flächen bleiben ganz, es entstehen also keine Fugen.
const GROSS = 8, ABSCHNITT = 4, GETEILT = [];
function abschnitte(geo) {
  const u = geo.userData; if (u.abschnitte !== undefined) return u.abschnitte; u.abschnitte = null;
  const G = geo.attributes, I = geo.index?.array; if (!I || !u.fern || I.length < 3000 || G.rfPiv) return null;
  if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox; if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < GROSS) return null;
  const P = werte(G.position), ps = G.position.itemSize, n = G.position.count, E = new Int32Array(n), wo = new Map(), wurzel = (i) => { while (E[i] !== i) i = E[i] = E[E[i]]; return i; };
  for (let i = 0; i < n; i++) { const o = i * ps, k = Math.round((P[o] - b.min.x) * 1000) + Math.round((P[o + 1] - b.min.y) * 1000) * 131072 + Math.round((P[o + 2] - b.min.z) * 1000) * 17179869184, w = wo.get(k); if (w === undefined) { wo.set(k, i); E[i] = i; } else E[i] = w; }   // gleicher Ort: eine Ecke
  for (let i = 0; i < I.length; i += 3) { const r = wurzel(I[i]), s = wurzel(I[i + 1]); if (s !== r) E[s] = r; const t = wurzel(I[i + 2]); if (t !== r) E[t] = r; }
  const K = new Map(); for (let i = 0; i < n; i++) { const r = wurzel(i), x = P[i * ps], z = P[i * ps + 2]; let k = K.get(r); if (!k) K.set(r, k = [x, x, z, z]); if (x < k[0]) k[0] = x; if (x > k[1]) k[1] = x; if (z < k[2]) k[2] = z; if (z > k[3]) k[3] = z; }
  for (const [r, k] of K) k[4] = Math.max(k[1] - k[0], k[3] - k[2]) > ABSCHNITT * 1.6 ? 'g' + r : Math.floor((k[0] + k[1]) / 2 / ABSCHNITT) + ',' + Math.floor((k[2] + k[3]) / 2 / ABSCHNITT);
  const listen = [I, u.fern[0], u.fern[1], u.weit, u.horizont, u.umriss], T = new Map();
  listen.forEach((L, s) => { if (L) for (let i = 0; i < L.length; i += 3) { const k = K.get(wurzel(L[i]))[4]; let t = T.get(k); if (!t) T.set(k, t = [[], [], [], [], [], []]); t[s].push(L[i], L[i + 1], L[i + 2]); } });
  if (T.size < 2) return null; const neu = new Int32Array(n), aus = [];
  for (const [k, t] of T) {
    neu.fill(-1); const alt = []; const L = t.map((l, s) => { if (!listen[s]) return undefined; const a = new Uint32Array(l.length); for (let i = 0; i < l.length; i++) { const v = l[i]; if (neu[v] < 0) { neu[v] = alt.length; alt.push(v); } a[i] = neu[v]; } return a; });
    const g = new THREE.BufferGeometry(); for (const q in G) { const W = werte(G[q]), s = G[q].itemSize, A = new Float32Array(alt.length * s); for (let i = 0; i < alt.length; i++) for (let e = 0; e < s; e++) A[i * s + e] = W[alt[i] * s + e]; g.setAttribute(q, new THREE.BufferAttribute(A, s)); }
    g.setIndex(new THREE.BufferAttribute(L[0], 1)); g.userData = { shared: u.shared, fern: [L[1], L[2]], abschnitte: null, eigen: k[0] === 'g' }; if (L[3]) g.userData.weit = L[3]; if (L[4]) g.userData.horizont = L[4]; if (L[5]) g.userData.umriss = L[5]; g.computeBoundingBox(); aus.push(g);
  }
  GETEILT.push(geo); return u.abschnitte = aus;   // nach dem Weltbau wieder frei (werteWeg)
}
// Schlichte Stoffe, die sich nur in der Farbe unterscheiden (Banner, Beschläge, einfarbige Möbel), teilen sich beim Zusammenfassen einen Stoff mit
// weißer Grundfarbe; die Farbe wandert in die Ecken. Wer eigene Shader, Leuchten oder userData hat, bleibt für sich (die Welt ändert ihn vielleicht);
// userData.sippe erlaubt es Stoffen mit demselben Shader-Zusatz.
const FAMILIEN = new Map(), FAMKEY = ['side', 'flatShading', 'transparent', 'opacity', 'alphaTest', 'alphaToCoverage', 'depthWrite', 'depthTest', 'blending', 'fog', 'visible', 'wireframe', 'toneMapped', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'forceSinglePass', 'reflectivity', 'normalMapType'];
function familie(m) {
  if (!m.isMeshLambertMaterial || (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && !m.userData.sippe) || Object.keys(m.userData).some(k => k !== 'shared' && k !== 'sippe') || m.emissive.getHex() || m.emissiveMap || Math.max(m.color.r, m.color.g, m.color.b) > 1) return null;
  let k = FAMKEY.map(q => m[q]).join() + m.normalScale.toArray() + (m.userData.sippe || ''); for (const q in m) if (m[q]?.isTexture) k += q + m[q].uuid; return k;
}

// Mitschrift beim Weltbau: welcher Baustein wo steht. Daraus baut die Holo-Karte (holomap.js) ihre Miniaturwelt. liste: { n Name, m Lage (16 Werte oder x y z Drehung Maß), t Teile, w Sichtweite des Netzes }
export const GESETZT = { an: false, liste: [] };
export const merke = (n, m, t, w) => { if (GESETZT.an) GESETZT.liste.push({ n, m: m.elements ? new Float32Array(m.elements) : m, t, w }); };
export class StaticBatch {
  constructor(opts = {}) { this.buckets = new Map(); this.opts = opts; }
  add(name, matrix, chunk = '') {
    const e = lib[name];
    if (!e) { console.warn('Baustein fehlt:', name); return; }
    if (!this.opts.stumm) merke(name, matrix, e.parts, this.opts.range);
    for (const p of e.parts) this.addGeo(p.geo, p.mat, matrix, chunk, p.stufen);
  }
  // stufen: [Netz ab der ersten, Netz ab der zweiten Grenze] (oder drei: erste, zweite, dritte) mit demselben Stoff (null = dort nichts): eigene Fernfassungen eines Bausteins, je Zelle umgeschaltet
  addGeo(geo, mat, matrix, chunk = '', stufen = null) {
    if (this.opts.stufen && !stufen && mat.map && !this.opts.frei?.test(chunk)) { const T = abschnitte(geo); if (T) { for (const t of T) this.addGeo(t, mat, matrix, chunk); return; } }
    if (geo.userData.eigen) chunk += '|e' + (this.eigen = (this.eigen || 0) + 1);   // eine große zusammenhängende Fläche hält ihre Nachbarn nicht fein
    if (!this.opts.roh) [geo, mat] = schlicht(geo, mat); const fern = geo.userData.fern;   // Fernstufe: gröbere Dreiecke auf denselben Ecken
    const frei = this.opts.frei?.test(chunk), g = this.opts.stufen ? Math.min(FEINZELLE, this.opts.cell ?? FEINZELLE) : this.opts.cell; if (g && !frei) { if (!geo.boundingBox) geo.computeBoundingBox(); geo.boundingBox.getCenter(MITTE).applyMatrix4(matrix); chunk += `|${Math.floor(MITTE.x / g)},${Math.floor(MITTE.z / g)}${this.opts.jeStoff ? '|' + mat.uuid : ''}`; if (this.opts.stufen) { const h = Math.floor((MITTE.y + 6) / 20); if (h) chunk += '|h' + h; } }   // jeStoff: jeder Bausatz mit eigenen Zellen (sonst hält ein großes Wandfeld den Baum daneben sichtbar und fein). Höhe in Bändern von 20 m: Ein Tropfstein an der Höhlendecke hält den Marktstand darunter nicht fein und sichtbar, und umgekehrt
    const key = (frei ? chunk : '') + '|' + mat.uuid;
    if (!this.buckets.has(key)) this.buckets.set(key, { mat, frei: frei ? chunk : null, zellen: new Map() });
    const z = this.buckets.get(key).zellen; if (!z.has(chunk)) z.set(chunk, []);
    const M = matrix.clone(); if (!stufen) { z.get(chunk).push({ geo, matrix: M, fern }); return; }
    if (stufen.length > 2) {   // drei Netze: mit Vorstufe (duenenglanz.js), das letzte gilt auch für alle ferneren Stufen
      const B = [2, 4, 56], je = new Map([[geo, 1]]); stufen.forEach((g, k) => { if (g) je.set(g, (je.get(g) || 0) | B[k]); }); for (const [g, st] of je) z.get(chunk).push(g === geo ? { geo, matrix: M, fern, st } : { geo: g, matrix: M, st }); return;
    }
    const [a, b] = stufen; z.get(chunk).push({ geo, matrix: M, fern, st: 1 | (a === geo ? 2 : 0) | (b === geo ? 60 : 0) }); if (a && a !== geo) z.get(chunk).push({ geo: a, matrix: M, st: 2 | (b === a ? 60 : 0) }); if (b && b !== a && b !== geo) z.get(chunk).push({ geo: b, matrix: M, st: 60 });
  }
  // Häufige Bausteine (opts.inst: ab so vielen Ecken in Summe) als Instanzen aus den Sammelnetzen herausnehmen. Bewegte Teile (rf…) tragen ihre Lage in den Ecken und bleiben
  auslagern(parent) {
    const W = new Map(), AB = this.opts.inst; for (const b of this.buckets.values()) if (b.frei === null) for (const l of b.zellen.values()) for (const q of l) { if (q.geo.attributes.rfPiv) continue; let w = W.get(q.geo); if (!w) W.set(q.geo, w = []); w.push(q); q.mat = b.mat; }
    let werk = null; const raus = new Set(); for (const [geo, l] of W) {
      const st = l[0].st ?? 63, mat = l[0].mat; if (l.length < 6 || l.length * geo.attributes.position.count < AB || l.some(q => (q.st ?? 63) !== st || q.mat !== mat)) continue;
      werk ||= new Stufenwerk(still(new THREE.Group()), this.opts); const F = l[0].fern;
      werk.art(geo, instanzMat(mat), [0, 1, 2, 3, 4, 5].map(s => !(st & 1 << s) ? null : s ? fernliste(geo, F, s - 1, this.grob) || geo.index?.array : geo.index?.array), l.map(q => q.matrix)); for (const q of l) raus.add(q);
    }
    if (!werk) return; parent.add(werk.parent); for (const [key, b] of this.buckets) { for (const [k, l] of b.zellen) { const r = l.filter(q => !raus.has(q)); if (r.length) b.zellen.set(k, r); else b.zellen.delete(k); } if (!b.zellen.size) this.buckets.delete(key); }
    if (globalThis.RW_BEHALTEN) console.log('Instanzen: ' + werk.arten.length + ' Bausteine, ' + werk.zahl + ' Netze, ' + raus.size + ' Stück');
  }
  build(parent) {
    const T = this.opts.stufen, G = this.grob = this.opts.grob && !this.opts.lod && T?.[2] ? [T[2], T[3] || 0, T[4] || 0].map(m => m < 1e3 ? m / 250 : 0) : null;   // ein Bildpunkt der Brille ist auf 60 m rund 4 cm
    this.opts.enger ??= this.opts.range >= 65 && (!this.opts.lod || this.opts.lod[0] === 'band');   // Kleinkram und ferner Grassaum: verschwinden bei Entlastung früher (tempo.js)
    if (this.opts.inst && !this.opts.lod && !this.opts.frost) this.auslagern(parent);
    const lod = this.opts.lod, eigene = new Map(), werk = new Zellwerk(still(new THREE.Group()), { range: this.opts.range, enger: this.opts.enger, mehr: this.opts.mehr, stufen: this.opts.stufen, verdeckt: this.opts.verdeckt, ab: lod?.[0] === 'far' ? lod[1] - 1 : lod?.[0] === 'band' ? lod[1][0] - 7 : 0 });
    const mats = (mat) => lod ? lodMaterial(mat, lod[0], lod[1], false) : this.opts.frost ? frostMaterial(mat) : mat;
    parent.add(werk.parent);
    if (!lod && !this.opts.frost) {
      const F = new Map(); for (const [key, b] of this.buckets) { const k = b.frei === null && familie(b.mat); if (k) { if (!F.has(k)) F.set(k, []); F.get(k).push([key, b]); } }
      for (const [k, l] of F) {
        if (l.length < 2) continue;
        let m = FAMILIEN.get(k); if (!m) { const v = l[0][1].mat; m = v.clone(); m.color.set(0xffffff); m.vertexColors = true; m.userData = { shared: true }; if (v.userData.sippe) { m.onBeforeCompile = v.onBeforeCompile; m.customProgramCacheKey = v.customProgramCacheKey; } FAMILIEN.set(k, m); }
        const neu = { mat: m, frei: null, zellen: new Map() };
        for (const [key, b] of l) { const c = b.mat.color, farbe = c.r === 1 && c.g === 1 && c.b === 1 ? null : [c.r, c.g, c.b], roh = !b.mat.vertexColors; for (const [ck, L] of b.zellen) { let z = neu.zellen.get(ck); if (!z) neu.zellen.set(ck, z = []); for (const q of L) { q.farbe = farbe; q.ohneFarbe = roh; z.push(q); } } this.buckets.delete(key); }
        this.buckets.set('|' + m.uuid, neu);
      }
    }
    for (const { mat, frei, zellen } of this.buckets.values()) {
      const list = [], teile = []; let start = 0;
      for (const [key, l] of zellen) { let count = 0; const teil = { key, start, count, box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }; for (const q of l) { q.teil = teil; list.push(q); if (!((q.st ?? 7) & 1)) continue; count += q.geo.index ? q.geo.index.count : q.geo.attributes.position.count; } teil.count = count; teile.push(teil); start += count; }
      if (frei === null && (!lod || this.opts.stufen)) {   // Stufen ohne eigene Liste zeigen auf die davor: kostet keinen Speicher
        const F = list.some(q => q.fern || q.st), anders = (k) => G && list.some(q => fernliste(q.geo, q.fern, k, G) !== fernliste(q.geo, q.fern, k - 1, G)), X = this.opts.stufen?.[4] && anders(4), H = X || (this.opts.stufen?.[3] && (list.some(q => q.geo.userData.horizont) || anders(3))), W = H || (this.opts.stufen?.[2] && (list.some(q => q.geo.userData.weit) || anders(2))); list.grob = G;
        if (F || W) { list.fern = [F ? 0 : 2, X ? 5 : H ? 4 : W ? 3 : 2]; for (const t of teile) t.fern = [...(F ? [0, 0, 0, 0] : [t.start, t.count, t.start, t.count]), 0, 0, ...(H ? [0, 0] : []), ...(X ? [0, 0] : [])]; for (let k = list.fern[0]; k < list.fern[1]; k++) { for (const q of list) q.teil.fern[k * 2 + 1] += fernzahl(q, k, G); for (const t of teile) { t.fern[k * 2] = start; start += t.fern[k * 2 + 1]; } } if (!W) for (const t of teile) t.fern.length = 4; }
      }
      const fm = mats(mat), geo = concat(list, fm, !!lod);
      if (frei === null) { werk.netz(geo, fm, teile); continue; }
      let c = eigene.get(frei); if (!c) { c = { key: frei, group: still(new THREE.Group()) }; parent.add(c.group); eigene.set(frei, c); }
      const mesh = new THREE.Mesh(geo, fm); mesh.matrixAutoUpdate = false; c.group.add(mesh);
    }
    this.buckets.clear(); if (werk.netze.length) werk.fertig(); else { werk.weg(); werk.parent.removeFromParent(); }
    return [...eigene.values()];
  }
}

// Sammelnetze nach Größe: Kleinkram endet nach weite[0] Metern, Mittelgroßes nach weite[1] (undefined: bleibt wie Großes bis zum Horizont). Was niedrig und breit ist (Beete, Pilzringe,
// Geröll), verschwindet in der Ferne in der Bodenlinie und zählt deshalb vor allem nach seiner Höhe. opts wie StaticBatch
const ACHSE = new THREE.Vector3();
export const ansicht = (name, k = 1) => { const B = lib[name]?.box; return B && !B.isEmpty() ? Math.max((B.max.y - B.min.y) * 1.25, 0.55 * Math.max(B.max.x - B.min.x, B.max.z - B.min.z)) * k : 99; };
export class Weitenwerk {
  constructor(opts, weite) { this.netze = [weite[0], weite[1], undefined].map(range => new StaticBatch({ ...opts, range })); if (!weite[1]) this.netze.splice(1, 1); }
  add(name, m, chunk) { const a = ansicht(name, ACHSE.setFromMatrixColumn(m, 1).length()); this.netze[Math.min(this.netze.length - 1, a < 1.8 ? 0 : a < 4.4 ? 1 : 2)].add(name, m, chunk); }
  build(parent) { return this.netze.flatMap(b => b.build(parent)); }
}

// Einfache Netze einer bewegten Gruppe je Stoff zusammenfassen (die Teile bewegen sich nur gemeinsam mit ihr)
export function buendeln(gruppe) {
  const je = new Map(); for (const o of [...gruppe.children]) if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.children.length && o.visible) { o.updateMatrix(); if (!je.has(o.material)) je.set(o.material, []); je.get(o.material).push(o); }
  for (const [mat, l] of je) { if (l.length < 2) continue; const m = new THREE.Mesh(concat(l.map(o => ({ geo: o.geometry, matrix: o.matrix })), mat, false), mat); m.name = l[0].name; for (const o of l) gruppe.remove(o); for (const g of new Set(l.map(o => o.geometry))) if (!g.userData.shared) g.dispose(); gruppe.add(m); }
}

// Gleiche Bausteine als Instanzen (volle Bäume) bis zu dist Metern: Der Shader blendet jede Instanz dort hart aus (Wechsel auf eine
// Fernstufe, die als zusammengefasstes Netz mit lod ['far', dist] danebenliegt). Gezeichnet wird nur, was im Blickfeld steht.
export class Scatter {
  constructor(dist, ab = 0, art = ab ? 'zone' : 'cut', stufen = null) {   // stufen(name): [ab1, ab2] Entfernungen für die mittlere und die ferne Fassung, je Pflanze umgeschaltet
    this.dist = dist; this.ab = ab; this.art = art; this.stufen = stufen; this.map = new Map(); }   // ab: erst ab dieser Entfernung (mittlere Stufe); art 'near': läuft weich aus (Gras), 'auslauf': mittlere Stufe, die weich ausläuft
  add(name, x, y, z, rot, scale) { let b = this.map.get(name); if (!b) { b = []; this.map.set(name, b); } b.push(x, y, z, rot, scale); if (GESETZT.an) merke(name, [x, y, z, rot, scale], lib[name]?.parts, 0); }
  build(parent) {
    const group = still(new THREE.Group()), werk = new Streuwerk(group, this.dist, this.ab, this.verdeckt), stoff = (l) => jeStoff(l).map(part => { const [geo, mat] = schlicht(part.geo, part.mat); return [geo, lodMaterial(mat, this.art, this.ab ? [this.ab, this.dist] : this.dist, true)]; }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); parent.add(group);
    for (const [name, l] of this.map) {
      const e = lib[name]; if (!e) { console.warn('Baustein fehlt:', name); continue; }
      const n = l.length / 5, mats = new Float32Array(n * 16), kugel = new Float32Array(n * 2), B = e.box, h = (B.min.y + B.max.y) / 2, r = Math.hypot(Math.max(-B.min.x, B.max.x), (B.max.y - B.min.y) / 2, Math.max(-B.min.z, B.max.z));
      for (let i = 0; i < n; i++) { const o = i * 5, sc = l[o + 4]; m.compose(p.set(l[o], l[o + 1], l[o + 2]), q.setFromAxisAngle(up, l[o + 3]), s.setScalar(sc)).toArray(mats, i * 16); kugel[i * 2] = h * sc; kugel[i * 2 + 1] = r * sc + 0.5; }
      const st = this.stufen?.(name), grob = st ? [groeber(name, 0), groeber(name, 1)].filter((g, k) => st[k] < this.dist) : []; if (grob.every(g => g === e.parts)) grob.length = 0;
      werk.art(stoff(e.parts), mats, kugel, grob.map(stoff), st, name);
    }
    this.map.clear(); return [];
  }
}
// Teile mit demselben Stoff (die neun hängenden Blüten des Rankenbaums) in ein Netz: ein Aufruf statt vieler. Drehpunkt und Bewegung stehen an den Ecken und gehen mit
function jeStoff(parts) {
  const M = new Map(); for (const p of parts) { const G = p.geo.attributes, k = p.mat.uuid + (p.geo.index ? '|i' : '') + Object.keys(G).sort().map(a => '|' + a + G[a].itemSize).join(''), l = M.get(k); if (l) l.push(p); else M.set(k, [p]); }
  if (M.size === parts.length) return parts;
  return [...M.values()].flatMap(l => { if (l.length < 2) return l; const geo = mergeGeometries(l.map(p => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.geo.attributes)) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(werte(a)), a.itemSize)); if (p.geo.index) g.setIndex(new THREE.BufferAttribute(Uint16Array.from(p.geo.index.array), 1)); return g; })); return geo ? [{ ...l[0], geo }] : l; });
}
// Teile der mittleren (k = 0) oder fernen (k = 1) Fassung eines Bausteins: das eigene Modell <Name>_mittel / _fern, sonst dieselben Ecken mit der gröberen Dreiecksliste, sonst die nächstfeinere Fassung
function groeber(name, k) {
  const e = lib[name], g = lib[name + (k ? '_fern' : '_mittel')]; if (g?.parts?.length && !(k && /Kiesel/.test(name) && e.parts[0].geo.userData.fern?.[1])) return g.parts;   // Kiesel: das eigene Fernmodell ist ein Klotz aus zwölf Dreiecken, die zweite Fernstufe bleibt rund
  if (!e.parts.some(p => p.geo.userData.fern?.[k])) return k ? groeber(name, 0) : e.parts; const G = e['grob' + k] ||= e.parts.map(p => { const L = p.geo.userData.fern?.[k]; if (!L) return p; const n = new THREE.BufferGeometry(); for (const [a, w] of Object.entries(p.geo.attributes)) n.setAttribute(a, w); n.setIndex(new THREE.BufferAttribute(L, 1)); n.boundingBox = p.geo.boundingBox; n.boundingSphere = p.geo.boundingSphere; n.userData.shared = true; return { ...p, geo: n }; });
  return G;
}

// Gebiete ein- und ausschalten: sichtbar, wenn die Kamera näher als range + Gebietsradius ist
export function updateChunks(chunks, cam) {
  for (const c of chunks) c.group.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < c.range + c.r;
}

// Mehrere gleiche Bausteine, die einzeln ein- und ausgeblendet werden: ein Zeichenaufruf je Teil. zeige(i, an)
// Ein Material, das im selben Bild mit und ohne Instanzen gezeichnet wird, lässt three jedes Mal das Programm neu suchen: Instanzen bekommen eine eigene Kopie
const instanzMats = new Map();
export function instanzMat(mat) { let m = instanzMats.get(mat); if (!m) { m = eigenesMat(mat); m.userData.shared = true; instanzMats.set(mat, m); } return m; }
export function instanzen(parent, name, mats, an = true) {
  const netze = (lib[name]?.parts || []).map(p => { const im = new THREE.InstancedMesh(p.geo, instanzMat(p.mat), mats.length); im.frustumCulled = false; im.matrixAutoUpdate = false; parent.add(im); return im; });
  // Nur die sichtbaren stehen vorn in der Liste, ausgeblendete kosten keine Dreiecke
  const da = mats.map(() => false), packe = () => { let n = 0; mats.forEach((m, i) => { if (da[i]) { for (const im of netze) im.setMatrixAt(n, m); n++; } }); for (const im of netze) { im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; } };
  if (an) da.fill(true); packe(); return { zeige(i, w) { if (da[i] !== w) { da[i] = w; packe(); } } };
}

// Eine gebaute Welt wieder freigeben (für Zufallskarten, die je Run neu entstehen). Geometrie und Materialien der Kits
// bleiben erhalten; freigegeben wird nur, was die Welt selbst erzeugt hat (zusammengefasste Geometrie, gemalte Texturen).
export function disposeGroup(group) {
  group.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    o.userData.zellen?.werk.weg();
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) {
      if (!m || m.userData.shared) continue;
      for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) { const t = m[k]; if (t && (t.isCanvasTexture || t.isDataTexture || t.userData.own)) t.dispose(); }
      if (m.uniforms) for (const u of Object.values(m.uniforms)) { const t = u?.value; if (t?.isTexture && (t.isCanvasTexture || t.isDataTexture || t.userData.own)) t.dispose(); }
      m.dispose();
    }
  });
  group.removeFromParent();
}

// Weltwechsel: Bausteine und Figuren, die in der Szene nicht vorkommen, von der Grafikkarte nehmen (Dorf und Pflanzen vom Grasland lagen sonst mit
// 180 MB noch im Höllenschlund bereit). gruppen: weitere Vorlagen (Effekte). Im Arbeitsspeicher bleiben sie; wird etwas wieder gebraucht, lädt three es von selbst neu hoch.
// ruht: Gruppe, die gerade nicht zu sehen ist (das Schloss während einer Ebene): ihre Texturen gehen mit (240 MB), die Formen bleiben oben,
// weil ihre Felder nach dem Hochladen freigegeben sind (siehe schlank() in cells.js)
export const verdraengt = new Map();   // von hd.js je Ebene ersetzte Bausteine: Name in lib -> { alt, neu }
// Bodenbilder und andere Texturen, die nur in Shader-Zusätzen stecken (hd.js, wasser.js): In der Szene findet man sie nicht, deshalb melden sie sich hier an
export const weltbilder = new Set();
export function grafikFrei(scene, gruppen = [], ruht = null) {
  const da = new Set(), merke = (m, f) => { for (const k in m) if (m[k]?.isTexture) f(m[k]); for (const k in m.uniforms) if (m.uniforms[k]?.value?.isTexture) f(m.uniforms[k].value); };
  const sammle = (o) => { if (o === ruht) return; if (o.geometry) da.add(o.geometry); for (const m of [].concat(o.material || [])) if (m) merke(m, t => da.add(t)); for (const c of o.children) sammle(c); }; sammle(scene);
  const weg = new Set(), nimm = (geo, m) => { if (geo && !da.has(geo)) weg.add(geo); if (m) merke(m, t => { if (!da.has(t)) weg.add(t); }); };
  for (const e of [...Object.values(lib), ...[...verdraengt.values()].map(o => o.alt)]) if (e) for (const p of e.parts) { nimm(p.geo, p.mat); nimm(null, p.still); }
  for (const s of [...Object.values(creatures), ...Object.values(animated)]) s.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) nimm(o.geometry, m); });
  for (const g of gruppen) g.traverse(o => { if (o.isMesh) nimm(o.geometry, o.material); });
  ruht?.traverse(o => { for (const m of [].concat(o.material || [])) if (m) merke(m, t => { if (!da.has(t) && !t.isRenderTargetTexture && t.image) weg.add(t); }); });
  for (const t of weltbilder) weg.add(t);
  for (const x of weg) x.dispose();
}
// Alle Texturen einer Gruppe sofort hochladen (hinter der Schwarzblende), damit Nebenräume nicht erst beim Hineinschauen laden
export function grafikHoch(gruppe, renderer) {
  const S = new Set(); gruppe.traverse(o => { for (const m of [].concat(o.material || [])) if (m) { for (const k in m) if (m[k]?.isTexture) S.add(m[k]); for (const k in m.uniforms) if (m.uniforms[k]?.value?.isTexture) S.add(m.uniforms[k].value); } });
  for (const t of S) if (t.image && !t.isRenderTargetTexture && t.version > 0) renderer.initTexture(t);
}

// Material eines Kits nach Namen (z. B. 'MI_WoodTrim' für eigene Geometrie mit den Texturen des Dorf-Pakets)
export function libMat(name) { for (const e of Object.values(lib)) for (const p of e.parts) if (p.mat.name === name) return p.mat; return null; }
