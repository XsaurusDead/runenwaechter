// Hochaufgelöste Kits der Ebenen: gemeinsames Laden, Einsetzen und Umschalten nach Entfernung.
// Jede Ebene hat ein Kit <datei>.glb (PC) und <datei>_mobil.glb (Quest) mit Bausteinen <PFX>_<Name>, dazu <datei>_fern.bin / <datei>_mobil_fern.bin
// (tools/assets/stufen.mjs). Ein Baustein hat Ursprung, Maße und Blickrichtung dessen, den er ersetzt, und tritt in lib an dessen Stelle.
//   <Name>  nah · <Name>_mittel  ab der ersten Grenze · <Name>_fern  ab der zweiten (eigene, gröbere Netze). Ohne eigene Fernfassung gibt es
//   gröbere Dreieckslisten auf denselben Ecken (die .bin-Datei). StaticBatch({ stufen: [m1, m2, m3] }) wechselt je Zelle, Scatter je Pflanze.
//   Ab der dritten Grenze (nur leichte Kits, tools/assets/weitstufe.mjs) gilt die Weitstufe geo.userData.weit: die Fernfassung mit noch weniger Dreiecken.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lib, verdraengt, weltbilder } from './assets.js';
import { fernstufen, horizont, vorstufen } from './mondschloss.js';
import { rueckseiten } from './rueckseiten.js';
import { moveMaterial } from './rfmove.js';
import { feuerFuer } from './feuer.js';
import { nahkit } from './nahbild.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const VOR = /^duenenglanz_mobil/, frueher = async (datei) => { if (VOR.test(datei)) await vorstufen('assets/' + datei + '_vor.bin').catch(e => console.warn('Vorstufe fehlt:', datei, e)); };   // Kits mit einer zusätzlichen Stufe vor der ersten
const RUECK = /^(bosswerk|morgenhain|reifkrone|erzherz|duenenglanz|glutthron|lebenswelt|stage[1-5]_neu)/;   // Kits mit einer Liste sichtbarer Rückseiten (rueckseiten.js)
const HORIZONT = /^(morgenhain|laubwerk|dorf|wiesenwerk|stage1_neu|lebenswelt\/w1|reifkrone|glutthron|duenenglanz|stage4_neu|stage2_neu|lebenswelt\/w2)_mobil/, ferner = async (datei) => { if (HORIZONT.test(datei)) await horizont('assets/' + datei + '_horizont.bin').catch(e => console.warn('Horizontstufe fehlt:', datei, e)); };   // leichte Kits mit vierter Stufe (tools/assets/horizont.mjs)
const KITS = {};   // Vorsatz -> { geladen, an, leicht }
export const kitHD = (pfx) => KITS[pfx] ||= { geladen: false, an: false, leicht: false };
export const hatHD = (pfx, name) => kitHD(pfx).an && !!lib[pfx + '_' + name];

// Geschlossenes Laub und Halme sind echte Formen: keine Lochmaske, aber beidseitig sichtbar. Die Rückseite behält die Lichtrichtung der Vorderseite,
// sonst wären Blätter von unten schwarz.
// Durchlicht: Die Sonne (erstes Richtungslicht) scheint schwach durch das Laub, am stärksten gegen das Licht gesehen. Ohne das sind Kronen von unten und auf der Schattenseite fast schwarz
const DURCHLICHT = `#if NUM_DIR_LIGHTS > 0
    { vec3 sr = directionalLights[0].direction; float gegen = max(0.0, 0.25 - 0.75 * dot(normal, sr)), blick = max(0.0, -dot(geometryViewDir, sr)); reflectedLight.directDiffuse += directionalLights[0].color * vec3(1.05, 1.04, 0.86) * diffuseColor.rgb * RECIPROCAL_PI * gegen * (0.62 + 0.55 * blick * blick * blick); }
  #endif`;
export function blattstoff(m) {
  m.alphaTest = 0; m.side = THREE.DoubleSide; if (m.userData.hdBlatt) return; m.userData.hdBlatt = true;
  const laub = /Leaves/.test(m.name);
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    if (laub) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + DURCHLICHT);
  };
  m.customProgramCacheKey = () => laub ? 'hdblattd' : 'hdblatt'; m.needsUpdate = true;
}
export const bild = (url) => new Promise((ok) => new THREE.TextureLoader().load(url, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.shared = true; weltbilder.add(t); ok(t); }, undefined, () => ok(null)));

// Feines Korn vor den Füßen (nur Brille, bis 5 m): dasselbe Kachelbild noch einmal enger gekachelt, damit der Boden aus der Nähe nicht verschwimmt. weg = Abstand
export const KORN = (probe) => ` float korn = 1.0 - smoothstep(1.6, 5.0, weg); if (korn > 0.0) diffuseColor.rgb *= 1.0 + (${probe}.g * 1.9 - 1.0) * 0.6 * korn;`;

// Kit laden; false, wenn es fehlt (dann bleibt alles beim alten Bausatz)
export async function ladeHD(loadKit, datei, pfx, leicht) {
  const k = kitHD(pfx); if (k.geladen) return true; const u = 'assets/' + datei + (leicht ? '_mobil' : '');
  try { await loadKit(u + '.glb'); } catch (e) { console.warn('HD-Kit fehlt, es bleibt beim alten Bausatz:', u, e); return false; }
  k.geladen = true; k.leicht = leicht; await fernstufen(u + '_fern.bin').catch(e => console.warn('Fernstufen fehlen, alles bleibt fein:', u, e)); await frueher(datei + (leicht ? '_mobil' : '')); if (RUECK.test(datei)) await rueckseiten(u + '_rueck.bin').catch(e => console.warn('Rückseiten fehlen:', u, e)); await ferner(datei + (leicht ? '_mobil' : '')); await feuerFuer(pfx, leicht); if (leicht) await nahkit(pfx, lib); return true;
}

// Zusatzkit ohne Bilder (tools/assets/kit_schonend.mjs): seine Bausteine ersetzen die gleichnamigen des Hauptkits und bekommen dessen Stoffe
export async function zusatzHD(loadKit, datei, pfx) {
  if (!kitHD(pfx).geladen) return; const eigen = (n) => n.startsWith(pfx + '_'), vor = new Set(Object.values(lib)), stoff = new Map(), key = (p) => (p.still || p.mat).name + '|' + !!p.mov;
  for (const [n, e] of Object.entries(lib)) if (eigen(n)) for (const p of e.parts) if (!stoff.has(key(p))) stoff.set(key(p), p);
  await loadKit('assets/' + datei + '.glb');
  for (const [n, e] of Object.entries(lib)) if (eigen(n) && !vor.has(e)) for (const p of e.parts) { let q = stoff.get(key(p)); if (!q) { const w = stoff.get((p.still || p.mat).name + '|' + !p.mov); if (w) { const s = w.still || w.mat; q = { mat: p.mov ? moveMaterial(s) : s, still: s }; } } if (q) { p.mat = q.mat; if (p.still) p.still = q.still || q.mat; } }
  await fernstufen('assets/' + datei + '_fern.bin').catch(e => console.warn('Fernstufen fehlen:', datei, e)); await frueher(datei); if (RUECK.test(datei)) await rueckseiten('assets/' + datei + '_rueck.bin').catch(e => console.warn('Rückseiten fehlen:', datei, e)); await ferner(datei); await feuerFuer(pfx, kitHD(pfx).leicht);
}

// Alle Teile einer Fernfassung mit demselben Stoff als ein Netz
const einNetz = (e, mat) => { const l = e.parts.filter(p => p.mat === mat).map(p => p.geo); if (l.length < 2) return l[0] || null; const g = mergeGeometries(l); g.userData.shared = true;
  for (const s of ['weit', 'horizont', 'umriss']) if (l.some(q => q.userData[s])) { let v = 0; const W = []; for (const q of l) { for (const i of q.userData[s] || (s === 'umriss' && q.userData.horizont) || q.userData.weit || q.index.array) W.push(i + v); v += q.attributes.position.count; } if (v < 65536) g.userData[s] = Uint16Array.from(W); } return g; };
export function stufen(e, mittel, fern) {
  const da = new Set();
  for (const p of e.parts) { if (e.laubneu && p.geo.userData.weit) { da.add(p.mat); continue; }   // neue Kronen (laubwerk.js): Äpfel, Blüten und Stamm behalten ihre geprüften Listen
    if (da.has(p.mat)) { p.stufen = [mittel ? null : p.geo, null]; continue; } da.add(p.mat); p.stufen = [mittel ? einNetz(mittel, p.mat) : p.geo, einNetz(fern || mittel, p.mat)]; }
  // Stoffe, die ein Baustein nur in der Ferne (oder nah nur als bewegtes Teil) hat: ein Dreieck ohne Fläche hält ihnen nah den Platz frei
  for (const x of [mittel, fern]) for (const p of x?.parts || []) if (!da.has(p.mat)) { da.add(p.mat); const q = { ...p, geo: leer(p.geo) }; q.stufen = [mittel ? einNetz(mittel, p.mat) || q.geo : q.geo, einNetz(fern || mittel, p.mat)]; e.parts.push(q); }
}
// Bildgeprüfte Listen bis zur dritten Stufe (tools/assets/bildstufen.mjs mit EIGEN=1) sehen besser aus als das alte, sehr grobe _fern-Netz und gehen ihm vor
const gerechnet = (e) => e.parts.every(p => p.feuer || p.geo.userData.weit || p.geo.index?.count < 100) && e.parts.some(p => p.geo.userData.weit);
const leer = (geo) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(a.itemSize * 3), a.itemSize, a.normalized)); g.setIndex([0, 1, 2]); g.userData.shared = true; return g; };
// ---- Einsetzen: je Ebene. main.js ruft vor jedem Weltbau setzeHD(id): erst kommt überall wieder der alte Bausatz in lib, dann treten die Kits
// dieser Ebene an dessen Stelle (sonst stünden z. B. in der Frostebene die Sommerbäume der Wiese). Eine Ebene meldet sich mit fuerEbene(id, fn) an.
const EBENEN = {}, ALT = verdraengt;   // Name in lib -> { alt, neu }
export const fuerEbene = (id, fn) => { (EBENEN[id] ||= []).push(fn); };
export function setzeHD(id) {
  for (const [n, o] of ALT) if (lib[n] === o.neu) { if (o.alt) lib[n] = o.alt; else delete lib[n]; }
  ALT.clear(); for (const k of Object.values(KITS)) k.an = false; for (const fn of EBENEN[id] || []) fn();
}
export const ersetze = (name, eintrag) => { const o = ALT.get(name); ALT.set(name, { alt: o ? o.alt : lib[name], neu: eintrag }); lib[name] = eintrag; };
// ziel(kurz) -> Name in lib, den der Baustein ersetzt (oder Liste von Namen, oder nichts)
export function tauscheHD(pfx, ziel = (kurz) => kurz) {
  const k = kitHD(pfx); if (!k.geladen || k.an) return false; k.an = true; const p0 = pfx + '_', alle = Object.keys(lib).filter(n => n.startsWith(p0));
  if (!k.fertig) {   // einmal je Kit: Laub-Shader und Fernstufen
    k.fertig = true; const stoffe = new Set(); for (const n of alle) { lib[n].hd = pfx; for (const p of lib[n].parts) { stoffe.add(p.mat); if (p.still) stoffe.add(p.still); } }
    for (const m of stoffe) if (/Leaves|Grass/.test(m.name)) blattstoff(m);
    for (const n of alle) if (!/_(mittel|fern)$/.test(n)) { const m = lib[n + '_mittel'], f = lib[n + '_fern']; if ((m || f) && !gerechnet(lib[n])) stufen(lib[n], m, f); }
  }
  for (const n of alle) {
    const kurz = n.slice(p0.length); if (/_(mittel|fern)$/.test(kurz)) continue; const m = lib[n + '_mittel'], f = lib[n + '_fern'];
    for (const alt of [].concat(ziel(kurz) || [])) { ersetze(alt, lib[n]); if (f) ersetze(alt + '_fern', f); if (m) ersetze(alt + '_mittel', m); }
  }
  return true;
}

const up = V(0, 1, 0);
export const lage = (x, y, z, rot = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), typeof s === 'number' ? V(s, s, s) : s);

// Eigenes Netz nur mit einer Fernstufe (1, 2 oder 3 = Weitstufe; fehlt sie, die nächstfeinere), mit eigenen Ecken, damit es beim Aufräumen der Welt für sich freigegeben werden kann
function weitnetz(geo, k) { const l = [geo.userData.fern?.[0], geo.userData.fern?.[1], geo.userData.weit].slice(0, k).filter(x => x?.length).pop(); if (!l) return geo; const g = geo.clone(); g.userData = {}; g.setIndex(new THREE.BufferAttribute(Uint16Array.from(l), 1)); return g; }

// Flügel sind dünn und werden beidseitig gezeichnet: die Dreiecke der Unterseite sieht dann niemand
function oberseite(geo) { const I = geo.index.array, N = geo.attributes.normal, l = []; for (let i = 0; i < I.length; i += 3) if (N.getY(I[i]) + N.getY(I[i + 1]) + N.getY(I[i + 2]) > 0) l.push(I[i], I[i + 1], I[i + 2]); if (l.length < I.length * 0.25) return geo; const g = geo.clone(); g.userData = {}; g.setIndex(new THREE.BufferAttribute(Uint16Array.from(l), 1)); return g; }

// ---- Geflügeltes in Schwärmen (Vögel, Schmetterlinge): Leib je Tier, Flügel zweimal, gemeinsam gezeichnet
// setze(i, lage, schlag): lage = Matrix4 des Tiers, schlag = Winkel der Flügel; weg(i) blendet es aus; grob: so viele Fernstufen gröber (0 bis 3)
export function schwarm(baustein, n, { farben = null, beidseitig = false, grob = 0 } = {}) {
  const T = lib[baustein].parts, leib = T.find(p => !p.mov), f1 = T.find(p => /^Fluegel1(_|$)/.test(p.node)), g = new THREE.Group(), stoff = (p, tint) => { const m = (p.still || p.mat).clone(); m.userData = { shared: false }; if (beidseitig || tint) m.side = THREE.DoubleSide; return m; };
  const netz = (p, zahl, tint) => { const q = grob ? weitnetz(p.geo, grob) : p.geo, im = new THREE.InstancedMesh(tint ? oberseite(q) : q, stoff(p, tint), zahl); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(im); return im; };
  const L = netz(leib, n), F = netz(f1, n * 2, !!farben), pv = f1.mov.piv, A = new THREE.Matrix4(), B = new THREE.Matrix4(), hin = new THREE.Matrix4().makeTranslation(pv.x, pv.y, pv.z), zur = new THREE.Matrix4().makeTranslation(-pv.x, -pv.y, -pv.z), spiegel = new THREE.Matrix4().makeScale(-1, 1, 1), NULL = new THREE.Matrix4().makeScale(0, 0, 0);
  if (farben) { const c = new THREE.Color(); for (let i = 0; i < n; i++) { c.set(farben[i % farben.length]); F.setColorAt(i * 2, c); F.setColorAt(i * 2 + 1, c); } }
  // Der zweite Flügel ist gespiegelt, seine Dreiecke laufen also andersherum: beidseitig zeichnen und das Licht trotzdem von der echten Oberseite rechnen
  F.material.side = THREE.DoubleSide; F.material.customProgramCacheKey = () => 'fluegel';
  F.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  return { gruppe: g, setze(i, m, schlag) { L.setMatrixAt(i, m); A.multiplyMatrices(hin, B.makeRotationZ(schlag)).multiply(zur); F.setMatrixAt(i * 2, B.multiplyMatrices(m, A)); F.setMatrixAt(i * 2 + 1, B.multiplyMatrices(m, spiegel).multiply(A)); },
    weg(i) { L.setMatrixAt(i, NULL); F.setMatrixAt(i * 2, NULL); F.setMatrixAt(i * 2 + 1, NULL); }, fertig() { L.instanceMatrix.needsUpdate = F.instanceMatrix.needsUpdate = true; } };
}

