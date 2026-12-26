// Erzherz: hochaufgelöste Modelle für die Kohlemine (Kits erzherz.glb und erzherz_mobil.glb, dazu assets/erzherz/ mit den Kreaturen, Fels und Sohle).
// Jeder Baustein EH_<Name> hat Ursprung, Maße und Blickrichtung des bisherigen und tritt in lib an dessen Stelle. Fehlt das Kit oder ein
// einzelner Baustein, bleibt es dort beim alten Bausatz.
//   Lichtfeld   Der Schein aller Lampen (mit Sichtprüfung) liegt als kleine 3D-Textur über der Grube. Alle Stoffe des Kits lesen daraus Helligkeit und
//               Lichtrichtung: So tragen Texturen, Relief, bewegte Teile und Fernstufen dasselbe Grubenlicht, ohne echte Lampen und ohne eigene Netze je Lampe.
//   Schale      Stöße, Firste, Sohle und Schluchten: dieselben Eckpunkte wie bisher, dazwischen fein unterteilt und grob behauen.
//   Sichtfeld   Welche Rasterzellen sind vom Standort aus zu sehen? Was hinter dem Fels liegt, wird nicht gezeichnet.
import * as THREE from 'three';
import { lib, StaticBatch } from './assets.js';
import { kitHD, hatHD, ladeHD, zusatzHD, tauscheHD, fuerEbene, bild, KORN } from './hd.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const EH = { fels: null, felsR: null, boden: null, bodenR: null, get an() { return kitHD('EH').an; }, get leicht() { return kitHD('EH').leicht; } };
export const hatEH = (name) => hatHD('EH', name);
// Umschaltgrenzen in Metern: enge Strecken, viele Kleinteile, daher deutlich kürzer als auf der Wiese
export const GRENZEN_EH = () => EH.leicht ? [9, 19] : [16, 36];
// Diese Bausteine der alten Bausätze braucht die Mine: sind alle im neuen Kit, werden die alten gar nicht erst geladen
const NAMEN = ['Fels_1', 'Fels_2', 'Fels_3', 'Geroell', 'Kohlehaufen', 'Erzader', 'Stalagmit', 'Stalaktit', 'Kristall', 'Felssaeule', 'Felswand', 'Leuchtpilz', 'Knochen', 'Skull', 'Portalbogen', 'Geode', 'Strecke', 'Gleis', 'Gleis_Bruch', 'Drehplatte', 'Druckplatte', 'Prellbock',
  'Lore', 'Lore_Ladung', 'Schubkarre', 'Dampfwinde', 'Bohrer', 'Dampfrohr', 'Foerderkorb', 'Grubenlampe', 'Grubenlampe_Gruen', 'Feuerkorb', 'Kette', 'Seilrolle', 'Leiter', 'Holzstapel', 'Balkenschutt', 'Barrel', 'BucketWooden_1', 'CrateWooden', 'Kerzen', 'Helm', 'Vesper', 'Vermessung', 'Proben', 'Marken', 'Werkzeug', 'Warnschild', 'Wegweiser'];
const punkt = (g) => { const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const b = new a.array.constructor(3 * a.itemSize); for (let i = 0; i < b.length; i++) b[i] = a.isInterleavedBufferAttribute ? 0 : a.array[i % a.itemSize]; o.setAttribute(k, new THREE.BufferAttribute(b, a.itemSize, a.normalized)); } o.setIndex([0, 1, 2]); o.userData.shared = true; return o; };
const GLEICHTAKT = /^EH_(Dampfrohr|Uhr|Grubentelefon|Foerderkorb|Lore|Schubkarre|Portalbogen|Geode)/;
// Das zerrissene Netz mit der Spinne ist im Quest-Kit auf 100 Dreiecke geschrumpft: Die Hälfte der Fäden fehlt, der Rest ist dick wie Schnur. Dort hängt sie stattdessen
// im vollständigen Netz von Spinnweben_1, an der Diagonale der Ecke gespiegelt, damit es anders aussieht als das leere. Pendelfäden und Spinne bleiben.
function ganzesNetz() {
  for (const [ziel, quelle] of [['EH_Spinnweben_3', 'EH_Spinnweben_1'], ['EH_Spinnweben_3_fern', 'EH_Spinnweben_1_fern']]) {
    const e = lib[ziel], alt = e?.parts[0], von = lib[quelle]?.parts[0]; if (!alt || !von || e.ganz || alt.geo.index.count > 330) continue; e.ganz = true;
    const g = von.geo.clone(), wende = (l) => { if (!l?.length) return l; const n = l.slice(); for (let i = 0; i < n.length; i += 3) { n[i + 1] = l[i + 2]; n[i + 2] = l[i + 1]; } return n; };
    for (const k of ['position', 'normal']) { const q = g.attributes[k]; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setXY(i, -y, -x); } }
    for (const k of ['rfPiv', 'rfA', 'rfB', 'rfC', 'rfD']) { const q = g.attributes[k], v = alt.geo.attributes[k]; if (q && v) for (let i = 0; i < q.array.length; i++) q.array[i] = v.array[i % q.itemSize]; }
    g.setIndex(new THREE.BufferAttribute(wende(g.index.array), 1)); g.userData = { ...von.geo.userData }; for (const k of ['fern', 'weit']) { const l = g.userData[k]; if (l) g.userData[k] = ArrayBuffer.isView(l) ? wende(l) : l.map(wende); }
    g.boundingBox = g.boundingSphere = null; e.parts[0] = { ...alt, geo: g };
  }
}
export async function ladeErzherz(loadKit, leicht) {
  if (!await ladeHD(loadKit, 'erzherz', 'EH', leicht)) return false;
  await zusatzHD(loadKit, 'erzherz' + (leicht ? '_mobil_plus' : '_plus'), 'EH').catch(e => console.warn('Zusatz fehlt:', e));   // Bausteine mit mehr Schmuck und Form: Quest aus dem PC-Kit, PC aus den vollen Einzelmodellen (tools/assets/voll_kit.mjs, kit_schonend.mjs)
  await zusatzHD(loadKit, 'stage3_neu' + (leicht ? '_mobil' : ''), 'EH').catch(e => console.warn('Neue Tiefenhallen fehlen:', e));   // große Hallenteile, ohne eigene Bilder (stages/76)
  if (leicht) ganzesNetz();
  if (!EH.fels) {
    const fein = leicht ? '_mobil' : '', farbe = (u) => bild('assets/erzherz/' + u).then(t => { if (t) { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; } return t; });
    [EH.fels, EH.boden, EH.felsR, EH.bodenR] = await Promise.all([farbe(`EH_Fels${fein}.jpg`), farbe(`EH_Boden${fein}.jpg`), bild(`assets/erzherz/EH_Fels_Relief${fein}.jpg`), bild(`assets/erzherz/EH_Boden_Relief${fein}.jpg`)]);
  }
  // Zahnräder und Gestänge: rfmove.js versetzt den Takt nach dem Drehpunkt, dadurch liefen Räder einer Maschine auseinander. Ein negativer Maßstab schaltet den Versatz ab.
  for (const [n, e] of Object.entries(lib)) if (GLEICHTAKT.test(n)) for (const p of e.parts) { const D = p.geo.attributes.rfD; if (D) for (let i = 0; i < D.count; i++) D.setW(i, -Math.abs(D.getW(i))); }
  // Pendelnde Lampen und Ähnliches ruhen in der Ferne: der starre Stoff der Fernfassung fehlt nah, ein leeres Dreieck meldet ihn dort an
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('EH_') && !/_(mittel|fern)$/.test(n)) for (const f of [lib[n + '_mittel'], lib[n + '_fern']]) for (const p of f?.parts || []) if (!e.parts.some(q => q.mat === p.mat)) e.parts.push({ geo: punkt(p.geo), mat: p.mat, node: n + '_Ruhe' });
  const fehlt = NAMEN.filter(n => !lib['EH_' + n]); if (fehlt.length) console.warn('Erzherz ohne:', fehlt.join(', ')); return !fehlt.length;
}
export function tauscheErzherz() {
  if (!tauscheHD('EH', (kurz) => ({ Grubentor: 'DoorsGothicArch', Mundloch: 'ArchGothic' })[kurz] || kurz)) return;
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('EH_')) for (const p of e.parts) { grubenlicht(p.mat); if (p.still) grubenlicht(p.still); }
}
fuerEbene(3, tauscheErzherz);

// ================================================================ Lichtfeld
const LF = { uEhL: { value: null }, uEhR: { value: null }, uEhO: { value: new THREE.Vector4() }, uEhT: { value: 0 } }, HOCH = 16;   // Schichten: 4 unter der Sohle, bis 5,6 m alle 0,7 m, darüber (große Höhle) alle 3 m
export const grubenzeit = (t) => { LF.uEhT.value = t; };
// Stoff liest das Lichtfeld (verkettet sich mit vorhandenen Shader-Zusätzen, etwa den Bewegungen). glanz: Stärke der Spitzlichter
// Kristalle und Pilze leuchten dazu aus sich heraus, am Rand stärker
export function grubenlicht(m, glanz = null) {
  if (m.userData.ehLicht || m.userData.feuer) return m; m.userData.ehLicht = true; const alt = m.onBeforeCompile, key0 = m.customProgramCacheKey, leucht = /Aqua|Lila|Gruen/.test(m.name), G = (glanz ?? (/Glanz|Aqua|Lila|Gruen/.test(m.name) ? 0.55 : 0.16)).toFixed(2);
  m.onBeforeCompile = function (sh, r) {
    alt.call(this, sh, r); Object.assign(sh.uniforms, LF);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler3D uEhL; uniform sampler3D uEhR; uniform vec4 uEhO; uniform float uEhT; varying vec3 vEhL; varying vec3 vEhD;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 eW = vec4(transformed, 1.0); vec3 eN = objectNormal;
    #ifdef USE_INSTANCING
      eW = instanceMatrix * eW; eN = mat3(instanceMatrix) * eN;
    #endif
    eW = modelMatrix * eW; vec3 q = eW.xyz + normalize(mat3(modelMatrix) * eN + 1e-5) * 0.32; float y = q.y >= 0.0 ? 4.0 + min(q.y, 5.6) / 0.7 + max(q.y - 5.6, 0.0) / 3.0 : 4.0 + q.y * 0.5714;
    vec3 c = vec3((q.x - uEhO.x) * uEhO.z, (clamp(y, 0.0, ${HOCH - 1}.0) + 0.5) / ${HOCH}.0, (q.z - uEhO.y) * uEhO.w);
    vec3 l = textureLod(uEhL, c, 0.0).rgb; l *= l * 4.0; l /= 1.0 + 0.42 * max(l.r, max(l.g, l.b)); vEhL = l * (1.0 + 0.055 * sin(uEhT * 9.1 + q.x * 0.6) * sin(uEhT * 5.3 + q.z * 0.8) + 0.03 * sin(uEhT * 1.7 + q.x * 0.23 + q.z * 0.31));
    vEhD = mat3(viewMatrix) * (textureLod(uEhR, c, 0.0).rgb * 2.0 - 1.0); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEhL; varying vec3 vEhD;')
      .replace('#include <lights_lambert_fragment>', `{ float eL = min(1.0, length(vEhD)); vec3 eD = vEhD / max(eL, 1e-3); float eF = 1.0 - 0.62 * eL + eL * 1.55 * max(0.0, dot(normal, eD) * 0.78 + 0.22);
    totalEmissiveRadiance += diffuseColor.rgb * vEhL * eF + vEhL * (0.25 + diffuseColor.rgb) * eL * ${G} * pow(max(dot(normal, normalize(eD + normalize(vViewPosition))), 0.0), 26.0); ${leucht ? `float eR = 1.0 - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb * (0.62 + 0.95 * eR * eR);` : ''} }
  #include <lights_lambert_fragment>`);
  };
  m.customProgramCacheKey = function () { return 'erzlicht' + G + leucht + (key0 ? key0.call(this) : ''); }; m.needsUpdate = true; return m;
}
// Figuren lesen dasselbe Lichtfeld: Wer an einer Lampe vorbeigeht, wird von ihr beschienen (creatures[…].stoff, siehe spawnCreature)
export const figurenlicht = (m) => { if (!EH.an) return; m.userData.ehLicht = false; grubenlicht(m, 0.22); };
// Lampen der Grube in die 3D-Textur rechnen. AMB: Grundlicht, staerke(l), weich(l): wie in world3.js
export function lichtfeld(L, AMB, VC, LR) {
  const { GS, X0, Z0, CW, CH, walk } = L, n = CW * CH * HOCH, A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), F = new Float32Array(CW * CH * HOCH * 6), da = new Uint8Array(CW * CH), LB = 8, E = new Map(), Y = Array.from({ length: HOCH }, (_, k) => k < 4 ? (k - 4) * 1.75 : k < 13 ? (k - 4) * 0.7 : 5.6 + (k - 12) * 3), hoch = L.imSaal || new Uint8Array(CW * CH), nahHoch = new Uint8Array(CW * CH);
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if (hoch[j * CW + i]) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (i + a >= 0 && j + b >= 0 && i + a < CW && j + b < CH) nahHoch[(j + b) * CW + i + a] = 1;   // große Höhlen samt Rand
  const ag = (AMB[0] * 0.3 + AMB[1] * 0.59 + AMB[2] * 0.11) * 0.45, GL = AMB.map(q => (q * 0.55 + ag) * 4.2);   // Grundlicht heller und weniger rot als früher, sonst versinken Fels und Holz zwischen den Lampen im Schwarz
  for (const l of L.lamps) { const R = l.R || LR; for (let bx = Math.floor((l.x - R) / LB); bx <= Math.floor((l.x + R) / LB); bx++) for (let bz = Math.floor((l.z - R) / LB); bz <= Math.floor((l.z + R) / LB); bz++) { const k = bx * 1000 + bz; if (!E.has(k)) E.set(k, []); E.get(k).push(l); } }
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
    if (!walk(i, j)) continue; const c = j * CW + i, x = X0 + (i + 0.5) * GS, z = Z0 + (j + 0.5) * GS, o = c * HOCH * 6; da[c] = 1; for (let k = 0; k < HOCH; k++) for (let q = 0; q < 3; q++) F[o + k * 6 + q] = GL[q];
    for (const l of E.get(Math.floor(x / LB) * 1000 + Math.floor(z / LB)) || []) {
      const dx = x - l.x, dz = z - l.z, dh = Math.hypot(dx, dz), R = l.R || LR; if (dh > R) continue;
      if (dh > 1.2) { const m = Math.ceil(dh / 0.45); let zu = false; for (let q = 1; q < m - 1; q++) if (!L.walkAt(l.x + dx * q / m, l.z + dz * q / m)) { zu = true; break; } if (zu) continue; }
      const kalt = l.c[2] > l.c[0] * 1.05, s = l.k * (kalt ? 2.3 : l.crystal ? 1.6 : 1.7) * (l.hidden ? 1 : VC.lk), w = l.soft || VC.soft, mix = kalt ? 0 : l.c[0] > l.c[1] ? 0.54 : 0.24, hell = (l.c[0] * 0.3 + l.c[1] * 0.59 + l.c[2] * 0.11) * mix, C = l.c.map(q => q * (1 - mix) + hell);   // etwas entsättigt, sonst wird alles Holz orange
      for (let k = 0; k < HOCH; k++) { const dy = Y[k] - l.y, d = Math.hypot(dh, dy); if (d > R) continue; const e = s / (1 + d * d / w) * (1 - d / R) ** 2, h = e * (l.c[0] * 0.3 + l.c[1] * 0.59 + l.c[2] * 0.11) / Math.max(0.5, d), p = o + k * 6; F[p] += C[0] * e; F[p + 1] += C[1] * e; F[p + 2] += C[2] * e; F[p + 3] -= dx * h; F[p + 4] -= dy * h; F[p + 5] -= dz * h; }
    }
  }
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const o = (j * CW + i) * HOCH * 6; if (da[j * CW + i] && !hoch[j * CW + i]) for (let k = 13; k < HOCH; k++) F.copyWithin(o + k * 6, o + 72, o + 78); }   // Stollen und Halle: über 5,6 m bleibt es bei der obersten Schicht
  // Fels ringsum bekommt das Licht der Nachbarzellen (zwei Ringe, in der großen Höhle vier), sonst zöge die Filterung Dunkelheit in den Gang
  for (let r = 0; r < 4; r++) { const neu = []; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const c = j * CW + i; if (da[c] || r > 1 && !nahHoch[c]) continue; const N = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && j + b >= 0 && i + a < CW && j + b < CH && da[(j + b) * CW + i + a]) N.push((j + b) * CW + i + a); if (N.length) neu.push([c, N]); }
    for (const [c, N] of neu) for (let q = 0; q < HOCH * 6; q++) { let s = 0; for (const m of N) s += F[m * HOCH * 6 + q]; F[c * HOCH * 6 + q] = s / N.length; } for (const [c] of neu) da[c] = 1; }
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) for (let k = 0; k < HOCH; k++) { const f = (j * CW + i) * HOCH * 6 + k * 6, p = (i + CW * (k + HOCH * j)) * 4, lum = F[f] * 0.3 + F[f + 1] * 0.59 + F[f + 2] * 0.11 + 1e-5; for (let q = 0; q < 3; q++) { A[p + q] = Math.min(255, Math.sqrt(F[f + q] / 4) * 255 + 0.5); B[p + q] = Math.max(0, Math.min(255, (F[f + 3 + q] / lum * 0.5 + 0.5) * 255)); } A[p + 3] = B[p + 3] = 255; }
  const tex = (D) => { const t = new THREE.Data3DTexture(D, CW, HOCH, CH); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 4; t.needsUpdate = true; return t; };
  LF.uEhL.value?.dispose(); LF.uEhR.value?.dispose(); LF.uEhL.value = tex(A); LF.uEhR.value = tex(B); LF.uEhO.value.set(X0, Z0, 1 / (GS * CW), 1 / (GS * CH));
}

// ================================================================ Sichtfeld: verdeckt(cx, cy, cz, B, b) für Zellwerk und StaticBatch
export function sichtfeld(L, reich, mehr = { v: 0 }) {
  const { GS, X0, Z0, CW, CH, walk } = L, S = new Uint8Array(CW * CH), N = 1080, weich = new Uint8Array(CW * CH); if (L.imSaal) for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if (L.imSaal[j * CW + i]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (i + a >= 0 && j + b >= 0 && i + a < CW && j + b < CH) weich[(j + b) * CW + i + a] = 1;
  let m = 0, ax = 1e9, az = 1e9, av = 0, frei = true;
  // Die Felsschale weicht bis zu RAND Zellen hinter die Kante des Rasters zurück (Ecken sind rund): Ein Blick, der nur diesen Streifen streift, geht weiter
  const RAND = 0.34, fest = (i, j, gx, gz, dx, dz, t0, t1) => {
    const ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9);
    let a = (i + (walk(i - 1, j) ? RAND : 0) - gx) * ix, b = (i + 1 - (walk(i + 1, j) ? RAND : 0) - gx) * ix; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    a = (j + (walk(i, j - 1) ? RAND : 0) - gz) * iz; b = (j + 1 - (walk(i, j + 1) ? RAND : 0) - gz) * iz; return Math.min(t1, Math.max(a, b)) >= Math.max(t0, Math.min(a, b));
  };
  const neu = (x, z) => {
    ax = x; az = z; av = mehr.v; const R = (reich + av) / GS; const gx = (x - X0) / GS, gz = (z - Z0) / GS, i0 = Math.floor(gx), j0 = Math.floor(gz); if (!walk(i0, j0)) { frei = true; return; } frei = false; if (++m > 250) { S.fill(0); m = 1; }
    for (let k = 0; k < N; k++) {
      const a = k / N * 6.2831853, dx = Math.cos(a), dz = Math.sin(a), sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = Math.abs(1 / (dx || 1e-9)), tz = Math.abs(1 / (dz || 1e-9)); let i = i0, j = j0, ux = (dx > 0 ? i + 1 - gx : gx - i) * tx, uz = (dz > 0 ? j + 1 - gz : gz - j) * tz, t = 0, tief = 0;
      while (t < R) { if (i < 0 || j < 0 || i >= CW || j >= CH) break; S[j * CW + i] = m; if (!walk(i, j) && fest(i, j, gx, gz, dx, dz, t, Math.min(ux, uz)) && (!weich[j * CW + i] || ++tief > 2)) break;   // die Wände der großen Höhle liegen weiter hinter dem Rasterrand
        if (ux < uz) { t = ux; ux += tx; i += sx; } else { t = uz; uz += tz; j += sz; } }
    }
  };
  return (cx, cy, cz, B, b) => {
    if (Math.abs(cx - ax) > 0.12 || Math.abs(cz - az) > 0.12 || Math.abs(mehr.v - av) > 0.5) neu(cx, cz); if (frei) return false;
    const i0 = Math.max(0, Math.floor((B[b] - X0) / GS - 1.1)), i1 = Math.min(CW - 1, Math.floor((B[b + 3] - X0) / GS + 1.1)), j0 = Math.max(0, Math.floor((B[b + 2] - Z0) / GS - 1.1)), j1 = Math.min(CH - 1, Math.floor((B[b + 5] - Z0) / GS + 1.1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (S[j * CW + i] === m) return false; return true;
  };
}

// ================================================================ Schale: quad() nimmt dieselben Vierecke wie der alte Aufbau und unterteilt sie
const TAFEL = (() => { const T = new Float32Array(4096 * 3); let s = 987654321; for (let i = 0; i < T.length; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0; T[i] = (s >>> 8) / 8388608 - 1; } return T; })();
// Vektorrauschen, linear zwischen den Gitterpunkten: ergibt ebene, kantige Brüche statt weicher Beulen
export function bruch(x, y, z, w, out, k) {
  x = x / w + 512; y = y / w + 512; z = z / w + 512; const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), u = x - i, v = y - j, t = z - l;
  for (let q = 0; q < 8; q++) { const a = q & 1, b = q >> 1 & 1, c = q >> 2, g = (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? t : 1 - t) * k, h = (Math.imul(i + a, 73856093) ^ Math.imul(j + b, 19349663) ^ Math.imul(l + c, 83492791)) >>> 5 & 4095; out[0] += TAFEL[h * 3] * g; out[1] += TAFEL[h * 3 + 1] * g; out[2] += TAFEL[h * 3 + 2] * g; }
}
export function felsschale(L, ruhig) {
  const n = EH.leicht ? 4 : 9, FELD = 8, { GS } = L, zellen = new Map(), T = [0, 0, 0], K = new Map(), S = [], teil = () => ({ pos: [], uv: [], col: [], idx: [], nr: [] }), TR = 4.2, TF = 2.4, still = new Map();
  const ruhe = (x, z) => { const k = Math.round(x * 2.5) * 4096 + Math.round(z * 2.5); let r = still.get(k); if (r === undefined) still.set(k, r = ruhig(x, z)); return r; };
  const bucket = (i, j) => { const k = 'f' + Math.floor(i / FELD) + ',' + Math.floor(j / FELD); let b = zellen.get(k); if (!b) zellen.set(k, b = { rock: teil(), floor: teil() }); return b; };
  let wulst = null;   // grobe Form dazu: wulst(x, y, z, T) verschiebt den Punkt um T und gibt zurück, wie hell er bleibt (Rinnen dunkler)
  function quad(b, p0, p1, p2, p3, mode) {
    const o = b.pos.length / 3, P = b.pos; let ux = p1.x - p0.x, uz = p1.z - p0.z; if (Math.abs(ux) + Math.abs(uz) < 1e-4) { ux = p2.x - p1.x; uz = p2.z - p1.z; } { const w = ((Math.round(Math.atan2(uz, ux) * 4 / Math.PI) + 8) % 4) * Math.PI / 4; ux = Math.cos(w); uz = Math.sin(w); }   // Bildrichtung längs der Wand, auf 45° eingerastet: Sonst verschiebt sich das Bild zwischen unterer und oberer Wandhälfte, je weiter draußen, desto mehr
    // Steile Deckenstücke (hohe Kammern) bekommen das Bild von der Seite wie eine Wand: Von oben aufgelegt zieht es sich dort in Streifen
    let hang = false; if (mode === 0) { const ax = p2.x - p0.x, ay = p2.y - p0.y, az = p2.z - p0.z, bx = p3.x - p1.x, by = p3.y - p1.y, bz = p3.z - p1.z, gx = ay * bz - az * by, gy = az * bx - ax * bz, gz = ax * by - ay * bx, f = Math.hypot(gx, gz); if (f > 1.12 * Math.abs(gy)) { hang = true; const w = Math.round(Math.atan2(gx, -gz) * 2 / Math.PI) * Math.PI / 2; ux = Math.cos(w); uz = Math.sin(w); } }
    for (let c = 0; c <= n; c++) for (let a = 0; a <= n; a++) {
      const s = a / n, t = c / n, w0 = (1 - s) * (1 - t), w1 = s * (1 - t), w2 = s * t, w3 = (1 - s) * t, x = p0.x * w0 + p1.x * w1 + p2.x * w2 + p3.x * w3, y = p0.y * w0 + p1.y * w1 + p2.y * w2 + p3.y * w3, z = p0.z * w0 + p1.z * w1 + p2.z * w2 + p3.z * w3;
      T[0] = T[1] = T[2] = 0; bruch(x, y * 1.35, z, 0.62, T, 0.62); bruch(x + 7.3, y * 1.2, z - 3.1, 0.27, T, 0.30); if (n > 4) bruch(x - 2.9, y * 1.3, z + 5.7, 1.45, T, 0.20); const rh = ruhe(x, z), hoch = Math.abs(y) < 0.02 ? 0 : Math.min(1, Math.abs(y) / 0.45) * (y > 2.2 || y < -0.5 ? 0.30 : 0.21) * rh, dy = hoch ? T[1] * hoch * 0.8 : (T[1] - 1) * 0.022;
      const wx = T[0] * hoch, wz = T[2] * hoch, B0 = T[0]; let hell = 1; if (wulst && mode !== 2) { T[0] = T[1] = T[2] = 0; hell = wulst(x, y, z, T); P.push(x + wx + T[0], y + dy + T[1], z + wz + T[2]); T[0] = B0; } else P.push(x + wx, y + dy, z + wz); if (mode === 1) b.uv.push((x * ux + z * uz) / TR, y / TR); else if (mode === 2) b.uv.push(x / TF, z / TF); else if (hang) b.uv.push((x * ux + z * uz) / TR, y * 1.22 / TR); else b.uv.push(x / TR, z / TR);
      const ao = p0.ao * w0 + p1.ao * w1 + p2.ao * w2 + p3.ao * w3; let g = T[0] * 0.09 + 0.9; T[0] = T[1] = T[2] = 0; bruch(x, y, z, 2.6, T, 1); g += T[0] * 0.13; const f = Math.max(0.1, Math.min(1, ao * g * hell)); b.col.push(f, f * (1 + T[1] * 0.035 - 0.02), f * (1 + T[2] * 0.06 - 0.05));
      const k = (Math.round(x * 250) + 32768) * 4294967296 + (Math.round(y * 250) + 4096) * 65536 + Math.round(z * 250) + 32768; let q = K.get(k); if (q === undefined) { q = S.length; K.set(k, q); S.push(0, 0, 0); } b.nr.push(q);
    }
    for (let c = 0; c < n; c++) for (let a = 0; a < n; a++) { const A = o + c * (n + 1) + a, B = A + 1, D = A + n + 1, C = D + 1; for (const [i, j, k] of (a + c) % 2 ? [[A, B, C], [A, C, D]] : [[A, B, D], [B, C, D]]) {
      b.idx.push(i, j, k); const ax = P[j * 3] - P[i * 3], ay = P[j * 3 + 1] - P[i * 3 + 1], az = P[j * 3 + 2] - P[i * 3 + 2], bx = P[k * 3] - P[i * 3], by = P[k * 3 + 1] - P[i * 3 + 1], bz = P[k * 3 + 2] - P[i * 3 + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (const e of [i, j, k]) { const q = b.nr[e]; S[q] += nx; S[q + 1] += ny; S[q + 2] += nz; } } }
  }
  const stoffe = {};
  function bau(werk, VC) {
    for (const [art, map, rel, tint, gl] of [['rock', EH.fels, EH.felsR, VC.tint, 0.10], ['floor', EH.boden, EH.bodenR, VC.tintF, 0.22]]) {
      const m = SCHALE[art] ||= Object.assign(grubenlicht(schalenstoff(new THREE.MeshLambertMaterial({ name: 'EH_' + art, map, normalMap: rel, vertexColors: true, normalScale: new THREE.Vector2(1.1, 1.1) }), art === 'rock' ? '3.84' : '8.7'), gl), {}); m.userData.shared = true; m.color.set(tint).multiplyScalar(art === 'rock' ? 1.0 : 1.5); stoffe[art] = m;
      let nv = 0, ni = 0; for (const z of zellen.values()) { nv += z[art].pos.length; ni += z[art].idx.length; } if (!ni) continue;
      const P = new Float32Array(nv), N = new Int8Array(nv / 3 * 4), U = new Float32Array(nv / 3 * 2), C = new Float32Array(nv), I = new Uint32Array(ni), teile = []; let o = 0, k = 0;
      for (const [key, z] of zellen) { const b = z[art]; if (!b.idx.length) continue; P.set(b.pos, o * 3); U.set(b.uv, o * 2); C.set(b.col, o * 3); for (let i = 0; i < b.nr.length; i++) { const q = b.nr[i], x = S[q], y = S[q + 1], w = S[q + 2], l = 127 / (Math.hypot(x, y, w) || 1), e = (o + i) * 4; N[e] = x * l; N[e + 1] = y * l; N[e + 2] = w * l; } for (let i = 0; i < b.idx.length; i++) I[k + i] = b.idx[i] + o; teile.push({ key, start: k, count: b.idx.length }); o += b.nr.length; k += b.idx.length; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); werk.netz(g, m, teile);
    }
  }
  // Weg vom Punkt (x, y, z) in Richtung (a, b) bis zum Fels, kleinster Wert über ein Feld w × h: daran hängen Uhr, Telefon, Fahne. undefined = kein Fels in Reichweite
  function wand(x, y, z, a, b, w, h) {
    let best; const T3 = []; for (const zl of zellen.values()) { const { pos: P, idx: I } = zl.rock; for (let i = 0; i < I.length; i += 3) { const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3; if (Math.abs(P[A] - x) > 2 || Math.abs(P[A + 2] - z) > 2 || Math.abs(P[A + 1] - y) > h + 0.6) continue; T3.push([A, B, C].map(q => [(P[q] - x) * -b + (P[q + 2] - z) * a, P[q + 1] - y, (P[q] - x) * a + (P[q + 2] - z) * b])); } }
    for (const u of [-0.45, 0, 0.45]) for (const v of [-0.45, 0, 0.45]) for (const [A, B, C] of T3) { const px = u * w, py = v * h, d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(d) < 1e-8) continue; const i = ((B[1] - C[1]) * (px - C[0]) + (C[0] - B[0]) * (py - C[1])) / d, j = ((C[1] - A[1]) * (px - C[0]) + (A[0] - C[0]) * (py - C[1])) / d; if (i < 0 || j < 0 || i + j > 1) continue; const t = i * A[2] + j * B[2] + (1 - i - j) * C[2]; if (Math.abs(t) < 1.2 && (best === undefined || t < best)) best = t; }
    return best;
  }
  return { bucket, quad, bau, stoffe, wand, form(f) { wulst = f; } };
}
const SCHALE = {};
// Dieselbe Textur ein zweites Mal in großem Maßstab darüber: bricht die Wiederholung der Kacheln. In der Brille stattdessen eng gekachelt, nur aus der Nähe
function schalenstoff(m, mittel) {
  if (EH.leicht) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n  { float weg = length(vViewPosition);${KORN(`vec3(min(texture2D(map, vMapUv.yx * 4.3).g * ${mittel}, 1.05))`)} }`); }; m.customProgramCacheKey = () => 'schale' + mittel; return m; }
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= 0.78 + 0.56 * texture2D(map, vMapUv * 0.217 + 0.37).g;'); }; m.customProgramCacheKey = () => 'schale'; return m;
}

// Türstöcke, Verzug: passender Baustein zu Breite und Art
const reihe = (n, l) => l.filter(k => hatEH(k))[n % Math.max(1, l.filter(k => hatEH(k)).length)];
export function tuerstock(w, art, n) {
  const breit = w > 3.6, schmal = w < 2.8, l = art === 'neu' ? breit ? ['Tuerstock_B1', 'Tuerstock_B2'] : ['Tuerstock_1', 'Tuerstock_2', 'Tuerstock_3'] : art === 'alt' ? breit ? ['Tuerstock_AltB1', 'Tuerstock_AltB2'] : ['Tuerstock_Alt_1', 'Tuerstock_Alt_2', 'Tuerstock_Alt_3'] : breit ? ['Tuerstock_BruchB'] : schmal ? ['Tuerstock_BruchS'] : ['Tuerstock_Bruch_1', 'Tuerstock_Bruch_2'];
  const name = reihe(n, l); return name && { name, sx: w / (breit ? 4 : schmal && art === 'bruch' ? 2.4 : 3.2) };
}
export function verzug(w, alt, n) { const breit = w > 3.6, name = reihe(n, alt ? breit ? ['Verzug_AltB'] : ['Verzug_Alt'] : breit ? ['Verzug_B'] : ['Verzug_1', 'Verzug_2']); return name && { name, sx: w / (breit ? 4 : 3.2) }; }
// Rundholz zwischen zwei Punkten (Baustein 1 m lang, Halbmesser 0,1, längs y)
export function balken(a, b, r, n) { const d = b.clone().sub(a), l = d.length(); return { name: n % 2 && hatEH('Rundholz_2') ? 'Rundholz_2' : 'Rundholz_1', m: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), n * 1.7)), V(r * 10, l, r * 10)) }; }
export const grubenbatch = (range, verdeckt, mehr) => new StaticBatch({ range, enger: false, mehr, cell: 5.6, stufen: GRENZEN_EH(), verdeckt, inst: 45000 });
// Zweitformen: derselbe Platz, aber nicht jedes Stück gleich
const ZWEIT = { Fels_1: ['Fels_4'], Fels_3: ['Fels_5'], Stalagmit: ['Stalagmit_2'], Stalaktit: ['Stalaktit_2'], Kristall: ['Kristall_2', 'Amethyst'], Leuchtpilz: ['Leuchtpilz_2'], Barrel: ['Barrel_2'], CrateWooden: ['CrateWooden_2'] };
export function spielart(name, x, z) { const l = ZWEIT[name]; if (!l) return name; const k = Math.abs(Math.round(x * 7.3 + z * 11.7)) % (l.length + 1); return k && hatEH(l[k - 1]) ? l[k - 1] : name; }
// Einrichtung der Kammern: Bett, Ofen, Lampentisch … an freien Stößen, wo der Raum breit genug ist (reine Zierde, steht dicht an der Wand).
// Läuft vor dem Lichtfeld, weil Stücke fern jeder Lampe eine eigene bekommen
const MOEBEL = ['Feldbett', 'Kohleofen', 'Lampentisch', 'Grubentelefon', 'Uhr', 'Spitzhacke_Einzeln', 'Seil_Haken', 'Fahne'], HAENGT = /telefon|Uhr|Haken|Fahne/, HAENGHOEHE = { Grubentelefon: 1.45, Uhr: 1.9, Seil_Haken: 1.7, Fahne: 2.25 };   // Aufhängung über dem Boden
export function kammern(L, hash, setze) {
  const l = MOEBEL.filter(hatEH), da = []; if (!l.length) return 0; const { GS, X0, Z0, CW, CH, walk } = L, T = L.taken; let nr = Math.floor(hash(L.seed & 1023, 3, 9) * l.length);
  for (let j = 4; j < CH - 4; j++) for (let i = 4; i < CW - 4; i++) {
    if (!walk(i, j) || L.imSaal?.[j * CW + i] || hash(i, j, 171) > 0.34) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if ([-1, 0, 1].some(k => walk(i + a + b * k, j + b + a * k) || !walk(i + b * k, j + a * k)) || [1, 2, 3, 4].some(k => !walk(i - a * k, j - b * k))) continue;   // gerade Wand im Rücken, vier Meter Raum davor
      const n = l[nr % l.length], B = lib['EH_' + n].box, t = B.max.z - B.min.z, w = B.max.x - B.min.x, kx = X0 + (i + 0.5 + a * 0.5) * GS, kz = Z0 + (j + 0.5 + b * 0.5) * GS, ab = HAENGT.test(n) ? 0.06 : 0.12 + t / 2, x = kx - a * ab, z = kz - b * ab;
      if (da.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.2) || L.pitAt(x, z, -1.6) || T.hit(T.rect(x, z, a ? t / 2 + 0.05 : w / 2, a ? w / 2 : t / 2 + 0.05), 0.05)) continue;
      T.add(T.rect(x, z, a ? t / 2 : w / 2, a ? w / 2 : t / 2), 'zier'); da.push([x, z, n, a, b]); nr++; const boden = HAENGT.test(n) ? HAENGHOEHE[n] : 0, d = HAENGT.test(n) ? 0.05 : 0.12 - B.min.z;
      setze(n, new THREE.Matrix4().makeRotationY(HAENGT.test(n) ? Math.atan2(a, b) : Math.atan2(-a, -b)).setPosition(kx - a * d, boden, kz - b * d));
      if (!L.lamps.some(o => !o.hidden && !(o.crystal && o.c[2] > o.c[0]) && Math.hypot(o.x - x, o.z - z) < 4.6)) L.lamps.push({ x: x - a * 1.4 + b * 0.55, y: 3.0, z: z - b * 1.25 + a * 0.55, c: [1, 0.72, 0.42], k: 1.0, R: 9, green: false });   // eigene Lampe, sonst steht das Stück im Dunkeln
      break;
    }
  }
  L.moebel = da; return da.length;   // [x, z, Name, Richtung zur Wand]
}

// Hängende Stücke aus kammern() an die wirkliche Felsfläche rücken
export function anDenFels(L, schale, moebel) {
  (L.moebel || []).forEach(([, , n, a, b], i) => { if (!HAENGT.test(n)) return; const m = moebel[i][1], B = lib['EH_' + n].box, e = m.elements, t = schale.wand(e[12], e[13] + (B.min.y + B.max.y) / 2, e[14], a, b, B.max.x - B.min.x, B.max.y - B.min.y); if (t === undefined) return; const d = t - B.max.z + 0.02; e[12] += a * d; e[14] += b * d; });
}
export const haengt = (n) => HAENGT.test(n);

// Rauch und Dampf aus den Schloten: weiche Teilchen an den Maschinen in der Nähe. [Baustein, x, y, z, Größe, Stöße je Sekunde, Farbe]
const SCHLOTE = [['Dampfwinde', -1.03, 2.05, -0.10, 1, 5, 0x3a3634], ['Dampfwinde', -0.80, 1.70, 0.06, 0, 5, 0x5a5e60], ['Bohrer', 0.235, 1.62, 0.40, 1, 3, 0x343030], ['Bohrer', -0.235, 1.62, 0.40, 1, 3, 0x343030], ['Dampfrohr', 0, 0, 0.14, 0, 4, 0x4a5456]], PU = V();
export function rauchen(L, dt, cam, fx) {
  if (!hatEH('Dampfwinde')) return; const l = L.schlote ||= L.props.flatMap(p => SCHLOTE.filter(s => s[0] === p.n).map(s => { const k = p.s || 1, c = Math.cos(p.rot || 0), n = Math.sin(p.rot || 0); return [p.x + (s[1] * c + s[3] * n) * k, p.y + s[2] * k, p.z + (s[3] * c - s[1] * n) * k, s]; }));
  for (const [x, y, z, s] of l) { const d = Math.hypot(x - cam.x, z - cam.z); if (d > 15 || Math.random() > dt * s[5] * (EH.leicht ? 0.6 : 1)) continue; (s[4] && fx.big || fx).emit(PU.set(x, y, z), 1, s[6], { speed: 0.16, life: s[4] ? 2.4 : 1.1, gravity: s[4] ? -0.28 : -0.5, drag: 0.4, jitter: 0.04 }); }
}
