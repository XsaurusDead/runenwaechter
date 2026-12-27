// Mondschloss: hochaufgelöste Einrichtung für das Magierschloss (Kits mondschloss.glb und mondschloss_mobil.glb).
// Jeder Baustein heißt wie der bisherige, nur mit MO_ davor, und hat denselben Ursprung, dieselbe Größe und Blickrichtung.
// Fehlt ein Baustein, lässt schloss.js ihn weg und meldet es in der Konsole.
import * as THREE from 'three';
import { feuerFuer } from './feuer.js';
import { rueckseiten } from './rueckseiten.js';
import { moveMaterial } from './rfmove.js';
import { lib, buendeln, instanzMat } from './assets.js';
import { hole } from './packung.js';

export const hat = (name) => !!lib['MO_' + name];
// Fernstufen (mondschloss_fern.bin, …_mobil_fern.bin): je Teil zwei kürzere Dreieckslisten auf denselben Ecken, für Möbel ab 6,5 m und ab 11 m Entfernung (cells.js).
// Aufbau: Länge des Kopfs, Kopf als JSON [[Baustein, Teil, Ecken, Indizes, Anfang 1, Länge 1, Anfang 2, Länge 2], …], dann 16-Bit-Indizes. Passt etwas nicht, bleibt das Teil fein.
export async function fernstufen(url) {
  const b = await hole(url), n = new DataView(b).getUint32(0, true), I = new Uint16Array(b, 4 + n);
  for (const [name, i, ecken, zahl, a1, l1, a2, l2, a3, l3] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { const U = lib[name]?.luecken, g = U?.includes(i) ? null : lib[name]?.parts[U ? i - U.filter(q => q < i).length : i]?.geo; if (!g || g.attributes.position.count !== ecken || g.index?.count !== zahl) continue;
    if (a1 >= 0) g.userData.fern = [I.subarray(a1, a1 + l1), I.subarray(a2, a2 + l2)]; if (l3) g.userData.weit = I.subarray(a3, a3 + l3); }   // weit: dritte Stufe (tools/assets/weitstufe.mjs)
}
// Vorstufe: eine zusätzliche Stufe vor der ersten (Quest, Ebene 4 ab 12 m), eigene Datei im selben Aufbau mit nur einer Liste. Vor rueckseiten() laden; duenenglanz.js reiht sie ein
export async function vorstufen(url) {
  const b = await hole(url), n = new DataView(b).getUint32(0, true), I = new Uint16Array(b, 4 + n);
  for (const [name, i, ecken, zahl, a, l] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { const U = lib[name]?.luecken, g = U?.includes(i) ? null : lib[name]?.parts[U ? i - U.filter(q => q < i).length : i]?.geo; if (l && g && g.attributes.position.count === ecken && g.index?.count === zahl) g.userData.vor = I.subarray(a, a + l); }
}
// Vierte Stufe („Horizont“, tools/assets/horizont.mjs): nur noch der Umriss, für die weite Ferne der Quest-Fassung; ein zweites Listenpaar (freiwillig) gilt ab der fünften Grenze. Zählt auf den Ecken nach rueckseiten(), also danach laden.
export async function horizont(url) {
  const b = await hole(url), n = new DataView(b).getUint32(0, true), I = new Uint16Array(b, 4 + n);
  for (const [name, i, ecken, zahl, a, l, a2, l2] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { const U = lib[name]?.luecken, g = U?.includes(i) ? null : lib[name]?.parts[U ? i - U.filter(q => q < i).length : i]?.geo; if (g && g.attributes.position.count === ecken && g.index?.count === zahl) { if (l) g.userData.horizont = I.subarray(a, a + l); if (l2) g.userData.umriss = I.subarray(a2, a2 + l2); } }
}
// Zusatzkits kommen ohne Bilder: ihre Teile bekommen die Stoffe des Hauptkits (gleicher Name, bewegt oder fest)
export async function zusatz(loadKit, url) {
  const vor = new Set(Object.values(lib)), stoff = new Map(), key = (p) => (p.still || p.mat).name + '|' + !!p.mov;
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('MO_')) for (const p of e.parts) if (!stoff.has(key(p))) stoff.set(key(p), p);
  await loadKit(url);
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('MO_') && !vor.has(e)) for (const p of e.parts) { let q = stoff.get(key(p)); if (!q) { const w = stoff.get((p.still || p.mat).name + '|' + !p.mov); if (w) { const s = w.still || w.mat; q = { mat: p.mov ? moveMaterial(s) : s, still: s }; stoff.set(key(p), q); } } if (q) { p.mat = q.mat; if (p.still) p.still = q.still || q.mat; } }
}
export const MO = { leicht: false };
export async function ladeMondschloss(loadKit, leicht) {
  MO.leicht = !!leicht;
  const u = 'assets/mondschloss' + (leicht ? '_mobil' : '');
  try { await loadKit(u + '.glb'); } catch (e) { console.warn('Mondschloss-Kit fehlt, das Schloss bleibt beim alten Bausatz', e); return; }
  await fernstufen(u + '_fern.bin').catch(e => console.warn('Fernstufen des Schlosses fehlen, alles bleibt fein', e));
  await rueckseiten(u + '_rueck.bin').catch(e => console.warn('Rückseiten des Schlosses fehlen', e)); await feuerFuer('MO', leicht);
}

// Möbel, die nur in den Häusern und Türmen des Graslands stehen (tools/assets/kit_teilen.py): mit Ebene 1 geladen
export async function ladeHausrat(loadKit, leicht) {
  const u = 'assets/mondschloss_haus' + (leicht ? '_mobil' : ''); try { await zusatz(loadKit, u + '.glb'); } catch (e) { console.warn('Hausrat fehlt, die Häuser bleiben schlichter', e); return; }
  await fernstufen(u + '_fern.bin').catch(e => console.warn('Fernstufen des Hausrats fehlen', e)); await rueckseiten(u + '_rueck.bin').catch(e => console.warn('Rückseiten des Hausrats fehlen', e)); await feuerFuer('MO', leicht);
}

// ---- Teile eines Bausteins. Einfärbbarer Stoff (Material MO_Farbstoff) bekommt den Farbton in die Ecken gerechnet: ein Material für alles.
const TINT = new Map();
function getoent(geo, c) {
  const k = geo.uuid + '|' + c; if (TINT.has(k)) return TINT.get(k);
  const g = geo.clone(), A = g.attributes.color, n = A.count, f = new Float32Array(n * 3), q = new THREE.Color(c);
  for (let i = 0; i < n; i++) { f[i * 3] = A.getX(i) * q.r; f[i * 3 + 1] = A.getY(i) * q.g; f[i * 3 + 2] = A.getZ(i) * q.b; }
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.userData.shared = true; TINT.set(k, g); return g;
}
export const teile = (name, ton = null) => lib['MO_' + name].parts.map(p => ({ ...p, geo: ton != null && /MO_Farbstoff/.test(p.mat.name) ? getoent(p.geo, ton) : p.geo }));
export const lichter = (name) => lib['MO_' + name]?.licht || [];
// Baustein in einen StaticBatch legen
export const lege = (batch, name, m, chunk, ton = null) => { for (const p of teile(name, ton)) batch.addGeo(p.geo, p.mat, m, chunk, p.stufen); };

// ---- Fernstufen für alles, was nicht im StaticBatch liegt (Weltkugel, Lichterkranz, fliegende Bücher): alle Listen hintereinander in einem Index, vor jedem Zeichnen
// der passende Abschnitt. Die Listen gelten für Maßstab 1; ein Buch in 0,3-facher Größe ist nach einem Drittel des Wegs so klein im Bild und wechselt entsprechend früher.
const AUGE = new THREE.Vector3(), ORT = new THREE.Vector3();
export const FERNAB = () => MO.leicht ? [6, 10, 18] : [9, 15, 30];
// T: [{ zahl: Ecken des Teils, u: userData mit fern und weit }] in der Reihenfolge, in der die Teile im Netz m liegen
function mitFerne(m, T) {
  const G = m.geometry, I0 = G.index?.array; if (!I0 || !T.some(t => t.u.fern) || T.reduce((n, t) => n + t.zahl, 0) !== G.attributes.position.count || T.some(t => !t.voll)) return;
  const L = [I0]; for (let k = 0; k < 3; k++) { const l = []; let vo = 0; for (const t of T) { const F = t.u.fern, I = F ? (k === 2 ? t.u.weit || F[1] : F[k]) : t.voll; for (let i = 0; i < I.length; i++) l.push(I[i] + vo); vo += t.zahl; } L.push(l); }
  const von = []; let n = 0; for (const l of L) { von.push([n, l.length]); n += l.length; } const I = new I0.constructor(n); L.forEach((l, i) => I.set(l, von[i][0]));
  const g = new THREE.BufferGeometry(); for (const k in G.attributes) g.setAttribute(k, G.attributes[k]); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(...von[0]); if (!G.boundingSphere) G.computeBoundingSphere(); g.boundingBox = G.boundingBox; g.boundingSphere = G.boundingSphere; m.geometry = g;
  const D = FERNAB(), K = G.boundingSphere; let stufe = 0;
  m.onBeforeRender = (r, s, cam) => {
    const e = m.matrixWorld, w = e.getMaxScaleOnAxis() || 1, d = AUGE.setFromMatrixPosition(cam.matrixWorld).distanceTo(ORT.copy(K.center).applyMatrix4(e)) / w - K.radius; let k = 0; while (k < 3 && d > D[k] * (stufe > k ? 0.9 : 1)) k++;
    stufe = k; g.setDrawRange(...von[k]);
  };
}

// ---- Baustein als eigene Gruppe, die das Spiel selbst bewegt (fliegendes Buch, Luftschiff, Lichterkranz, Händler).
// rfmove.js würfelt den Takt sonst aus dem Standort; wandert der Drehpunkt, würde er springen. Ein negativer Maßstab (rfD.w) schaltet das ab.
// wahl: nur diese Teile nehmen
export function gruppe(name, { ton = null, takt = 0, wahl = null } = {}) {
  const g = new THREE.Group(), je = new Map(); g.name = 'MO_' + name;
  for (const p of teile(name, ton)) {
    if (wahl && !wahl(p)) continue;
    let geo = p.geo;
    if (geo.attributes.rfD) { geo = geo.clone(); const A = geo.attributes.rfD, D = new Float32Array(A.count * 4); for (let i = 0; i < A.count; i++) { D[i * 4] = A.getX(i) + takt; D[i * 4 + 1] = A.getY(i); D[i * 4 + 2] = A.getZ(i); D[i * 4 + 3] = -1; } geo.setAttribute('rfD', new THREE.BufferAttribute(D, 4)); geo.userData = {}; }
    const m = new THREE.Mesh(geo, p.mat); m.frustumCulled = !geo.attributes.rfD; g.add(m);
    if (!je.has(p.mat)) je.set(p.mat, []); je.get(p.mat).push({ zahl: geo.attributes.position.count, voll: p.geo.index?.array, u: p.geo.userData });
  }
  buendeln(g); for (const m of g.children) { if (m.geometry.attributes.rfD) m.frustumCulled = false; mitFerne(m, je.get(m.material)); }
  return g;
}

// Einzelne Teile eines Bausteins um einen Drehpunkt bewegen (Türflügel)
function gelenk(name, wahl, x, y, z) { const g = new THREE.Group(), k = gruppe(name, { wahl }); g.position.set(x, y, z); k.position.set(-x, -y, -z); g.add(k); return g; }

// Dieselben Ecken mit einer anderen Dreiecksliste
export const mitListe = (geo, l) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(l, 1)); g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere; g.userData = { shared: true }; return g; };

// ---- Rollleitern (Clip „Rollen“): alle zusammen ein Aufruf je Teil. Ab und zu gleitet eine wie von Geisterhand am Regal entlang, nie dicht am Spieler.
// liste: [{ a, y, m, col }] – Winkel, Stockwerk, Lage in Ruhe, Kreis der Kollision; R: Radius der Laufbahn, F: Radius der Füße
export function macheLeitern(liste, R, F) {
  const root = new THREE.Group(), rad = 0.053, je = [], weg = liste.map(() => 0), M = new THREE.Matrix4(), D = new THREE.Matrix4(), W = new THREE.Matrix4(), T = new THREE.Matrix4();
  for (const p of teile('Rollleiter')) { const n = /_RadL$/.test(p.ast) ? 2 : /_RadR$/.test(p.ast) ? 0 : 1; if (!n) continue; const netz = (geo) => { const im = new THREE.InstancedMesh(geo, instanzMat(p.mat), liste.length * n); im.frustumCulled = false; im.count = 0; im.visible = false; root.add(im); return im; }, F = p.geo.userData.fern; je.push([[netz(p.geo), F ? netz(mitListe(p.geo, F[0])) : null], n]); }
  // Nahe Leitern fein, ab der ersten Grenze die Fernliste; jede Fassung zeichnet ihre Leitern in einem Rutsch
  const weitweg = liste.map(() => 0), lege_ = () => { for (const [N, n] of je) for (let s = 0; s < 2; s++) { const im = N[s]; if (!im) continue; let q = 0; for (let i = 0; i < liste.length; i++) { if (N[1] && weitweg[i] !== s) continue; const [m, r] = lagen[i]; if (n === 1) im.setMatrixAt(q++, m); else for (const x of r) im.setMatrixAt(q++, x); } im.count = q; im.visible = q > 0; im.instanceMatrix.needsUpdate = true; } };
  const lagen = liste.map(() => [new THREE.Matrix4(), [new THREE.Matrix4(), new THREE.Matrix4()]]);
  const stelle = (i, gleich = true) => {
    const l = liste[i], w = weg[i], [m, r] = lagen[i]; M.multiplyMatrices(D.makeRotationY(-w / R), l.m); W.makeTranslation(-0.26, rad, 0.75).multiply(T.makeRotationZ(-w / rad)).multiply(T.makeTranslation(0.26, -rad, -0.75));
    m.copy(M); for (let k = 0; k < 2; k++) r[k].multiplyMatrices(M, T.makeTranslation(k * 0.52, 0, 0)).multiply(W); if (gleich) lege_();
    if (l.col) { l.col.x = Math.cos(l.a + w / R) * F; l.col.z = Math.sin(l.a + w / R) * F; }
  };
  liste.forEach((_, i) => stelle(i, false)); lege_(); let i = -1, von = 0, nach = 0, zeit = 0, dauer = 1, pause = 6;
  return { root, weg, update(dt, cam) {
    { const ab = FERNAB()[0]; let neu = false; for (let q = 0; q < liste.length; q++) { const e = lagen[q][0].elements, d = Math.hypot(cam.x - e[12], cam.y - e[13] - 1.4, cam.z - e[14]) - 1.2, s = d > ab * (weitweg[q] ? 0.9 : 1) ? 1 : 0; if (s !== weitweg[q]) { weitweg[q] = s; neu = true; } } if (neu) lege_(); }
    if (i < 0) { pause -= dt; if (pause > 0) return; pause = 5 + Math.random() * 7; const j = Math.floor(Math.random() * liste.length), l = liste[j]; if (Math.abs(cam.y - 1.6 - l.y) < 2 && Math.hypot(cam.x - Math.cos(l.a) * F, cam.z - Math.sin(l.a) * F) < 2.4) return; i = j; von = weg[j]; nach = von ? (Math.random() < 0.6 ? 0 : -von) : Math.random() < 0.5 ? 0.52 : -0.52; zeit = 0; dauer = Math.abs(nach - von) * 2.6; }
    zeit += dt; const f = Math.min(1, zeit / dauer); weg[i] = von + (nach - von) * f * f * (3 - 2 * f); stelle(i); if (f === 1) i = -1;
  } };
}

// ---- Portal im Süden (Clip „Oeffnen“): beide Flügel schwingen in die Halle auf, dahinter wirbelt das Tor in der Farbe der gewählten Ebene.
// Drehwinkel des Clips alle 0,25 s in Grad; umriss: [[Höhe, halbe Breite], …] der Öffnung in Metern
const OEFFNEN = [0, 7, 23, 45, 68, 88, 99, 102, 101, 100];
export function macheTor(umriss, massstab) {
  const root = new THREE.Group(), fl = new THREE.Group(), L = gelenk('DoorsGothicArch', p => /_L$/.test(p.ast), -1.098, 0, 0), R = gelenk('DoorsGothicArch', p => /_R$/.test(p.ast), 1.098, 0, 0); fl.scale.setScalar(massstab); fl.add(L, R); root.add(fl);
  const sh = new THREE.Shape(); umriss.forEach(([y, h], i) => i ? sh.lineTo(h, y) : sh.moveTo(h, y)); for (let i = umriss.length - 1; i >= 0; i--) sh.lineTo(-umriss[i][1], umriss[i][0]);
  const mat = new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 }, f: { value: new THREE.Color(0x6ab0ff) }, k: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; uniform vec3 f; uniform float k; varying vec3 vP;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec2 p = vP.xy - vec2(0.0, 1.75); float r = length(p * vec2(1.25, 0.9)), a = atan(p.y, p.x);
        float w = sin(a * 3.0 + log(r + 0.08) * 6.0 + t * 1.1) * 0.5 + 0.5, v = sin(a * 5.0 - log(r + 0.05) * 9.0 + t * 0.7) * 0.5 + 0.5;
        vec3 c = mix(vec3(0.02, 0.025, 0.08), f * 0.55, w * 0.55 + v * 0.2) + f * 0.9 * smoothstep(0.62, 0.0, r) + vec3(0.5) * smoothstep(0.22, 0.0, r);
        vec2 g = vec2(a * 3.8197, log(r + 0.05) * 5.0 + t * 0.35), id = floor(g), q = fract(g) - 0.5; c += (f * 0.5 + 0.5) * smoothstep(0.16, 0.0, length(q)) * step(0.72, h2(mod(id, 24.0))) * 0.8;
        gl_FragColor = vec4(c * k, 1.0); }` });
  const portal = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); portal.position.z = -0.1; portal.visible = false; root.add(portal);
  let auf = 0, offen = false;
  return { root, portal, get offen() { return offen; }, stelle(k) { auf = k; }, update(dt, t, nahe, farbe) {
    const war = offen; offen = nahe; auf = THREE.MathUtils.clamp(auf + (offen ? dt : -dt * 1.2), 0, 2.25); const f = Math.min(auf / 0.25, 8.999), i = Math.floor(f), w = (OEFFNEN[i] + (OEFFNEN[i + 1] - OEFFNEN[i]) * (f - i)) * 0.82 * Math.PI / 180;
    L.rotation.y = -w; R.rotation.y = w; portal.visible = auf > 0; mat.uniforms.t.value = t; mat.uniforms.k.value = Math.min(1, auf); mat.uniforms.f.value.lerp(farbe, Math.min(1, dt * 3)); return offen && !war;
  } };
}
