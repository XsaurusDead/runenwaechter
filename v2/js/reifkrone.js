// Reifkrone: hochaufgelöste Modelle für das Frostschloss (Kits reifkrone.glb und reifkrone_mobil.glb, dazu assets/reifkrone/ mit Kreaturen, den
// drei Modellen mit eigenen Clips und dem Schneeboden). Jeder Baustein RK_<Name> hat Ursprung, Maße und Blickrichtung des bisherigen (RF_… aus
// Raureif, NZ_… aus Nordlicht) und tritt in lib an dessen Stelle: Layout, Kollision und alle Aufrufe bleiben. Fehlt das Kit, bleibt alles beim alten.
import * as THREE from 'three';
import { lib, animated, werte } from './assets.js';
import { lader } from './lader.js';
import { moveMaterial } from './rfmove.js';
import { feuerImModell } from './feuer.js';
import { registerRune } from './rune-player.js';
import { kitHD, hatHD, ladeHD, zusatzHD, tauscheHD, ersetze, fuerEbene, bild, lage, KORN } from './hd.js';

// boden, relief: Feinstruktur des Schnees · eis: Stärke der Lichtkante (die Stimmung setzt sie)
export const RK = { boden: null, relief: null, eis: { value: 1 }, get an() { return kitHD('RK').an; }, get leicht() { return kitHD('RK').leicht; } };
export const hatRK = (name) => hatHD('RK', name);
// Diese Bausteine hießen im alten Spiel NZ_… (Paket Nordlicht), alle anderen RF_… (Raureif). Damit steht jeder Name auch ohne die alten Kits fest
const NZ = ['Eissperre', 'Geroell', 'Gipfel', 'Gleis', 'Grubenlampe', 'Hof', 'Holzstapel', 'Lore', 'Minentor', 'Portalbogen', 'Ruine', 'See', 'Spalte', 'Tunnel'], OHNE = /^(Beutetrank|Zauberrolle|KeyGold|Muenze|Wolke_|Torrune|Stollen)/;
// Kit vollständig? Dann lädt die Ebene die alten Bausätze gar nicht erst
export const reifkroneDa = () => kitHD('RK').geladen && ['Mauer', 'Turm', 'Hof', 'See', 'Siegel', 'Tunnel'].every(n => lib['RK_' + n]);
// Umschaltgrenzen in Metern: feste Dinge, Kleinkram und Pflanzen, Bäume
export const GRENZEN2 = () => RK.leicht ? { fest: [9, 24, 40, 80, 130], klein: [6, 14, 26], baum: 10, wald: 34, weit: [1e4, 1e4, 68, 110] } : { fest: [15, 40, 72], klein: [11, 26, 48], baum: 21, wald: 56 };

// Eis: helle Lichtkante gegen den Himmel und ein zweiter, mit dem Blick verschobener Blick in die Textur – Risse und Blasen liegen dadurch tiefer
function eisstoff(m) {
  if (m.userData.rkEis) return; m.userData.rkEis = true; const vor = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() || '';
  m.onBeforeCompile = (sh, r) => {
    if (vor && vor !== THREE.Material.prototype.onBeforeCompile) vor.call(m, sh, r); sh.uniforms.uEisK = RK.eis;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uEisK;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 bl = normalize(vViewPosition); float kante = pow(1.0 - abs(dot(normalize(normal), bl)), 2.4);
        #ifdef USE_MAP
          float innen = texture2D(map, vMapUv + vec2(bl.x * 0.014 + bl.y * 0.009, 0.0)).g; totalEmissiveRadiance += diffuseColor.rgb * innen * innen * 0.16 * uEisK;
        #endif
        totalEmissiveRadiance += vec3(0.42, 0.74, 0.95) * kante * 0.62 * uEisK; }`);
  };
  m.customProgramCacheKey = () => 'rkeis' + k0; m.needsUpdate = true;
}
// Schneegrate auf dem Dach des Wachturms: Die Seitenkanten der Schneerolle zeigen nach unten und sind dunkelblau eingefärbt, von oben (Besen!) sah das Dach dadurch aufgerissen aus
function glaetteGrate() {
  for (const { geo } of lib.RK_Wachturm?.parts || []) { const { position: P, normal: N, color: F } = geo.attributes; if (!F || !P?.array) continue;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i); if (y < 7.8 || y > 9.7 || ny > 0.35 || F.getZ(i) - F.getX(i) < 0.08 || Math.abs(Math.abs(x) - Math.abs(z)) > 0.6) continue;
      if (Math.abs(N.getX(i)) > Math.abs(N.getZ(i)) ? Math.abs(x) < 0.02 : Math.abs(z) < 0.02) continue; const quer = Math.abs(x) > Math.abs(z); N.setXYZ(i, quer ? 0.62 * Math.sign(x) : 0, 0.785, quer ? 0 : 0.62 * Math.sign(z)); F.setXYZ(i, 0.95, 0.96, 0.98); } }
}
export async function ladeReifkrone(loadKit, leicht) {
  if (!await ladeHD(loadKit, 'reifkrone', 'RK', leicht) || RK.boden) return;
  await zusatzHD(loadKit, 'reifkrone' + (leicht ? '_mobil_plus' : '_plus'), 'RK').catch(e => console.warn('Zusatz fehlt:', e));   // Bausteine mit mehr Schmuck und Form: Quest aus dem PC-Kit, PC aus den vollen Einzelmodellen (tools/assets/voll_kit.mjs, kit_schonend.mjs)
  await zusatzHD(loadKit, 'stage2_neu' + (leicht ? '_mobil' : ''), 'RK').catch(e => console.warn('Neue Frostbauten fehlen:', e));   // Jagdhütte, Langschiff, Runenkreis, Frostfall, Eisbogenbrücke, Walgerippe, Lager und das Höhlenkit (stages/74-frostbauten)
  await Promise.all([bild('assets/reifkrone/RK_Boden.jpg').then(t => { RK.boden = t; }), bild('assets/reifkrone/RK_Boden_Relief.jpg').then(t => { RK.relief = t; })]);
  glaetteGrate();
}
// Modelle mit eigenen Clips (Eissperre „Open“, Minentor „Break“, Grubenlampe „Idle“): einzelne Dateien ohne Bilder, sie nehmen die Stoffe des Kits
export async function ladeBewegt(n, leicht, laden) {
  if (!kitHD('RK').geladen) return false; const key = 'NZ_' + n;
  try { await laden(key, `assets/reifkrone/${n}${leicht ? '_mobil' : ''}.glb`); } catch { return false; }
  const stoffe = new Map(); for (const k of Object.keys(lib)) if (k.startsWith('RK_')) for (const p of lib[k].parts) if (!p.mov && !stoffe.has(p.mat.name)) stoffe.set(p.mat.name, p.still || p.mat);
  animated[key].scene.traverse(o => { if (o.isMesh && stoffe.has(o.material.name)) o.material = stoffe.get(o.material.name); }); feuerImModell(animated[key].scene); return true;
}
// Angriffseffekte: Die Quest nimmt die leichte Fassung <id>_mobil.glb; was fehlt, lädt preload wie bisher als <id>.glb
export async function ladeFrosteffekte(ids, leicht, preload) {
  if (leicht) await Promise.all(ids.map(id => lader.loadAsync(new URL(`../assets/spells/${id}/${id}_mobil.glb`, import.meta.url).href).then(g => registerRune(id, g)).catch(() => {})));
  return preload(ids);
}
// Trankinhalt: Farbton gehört ins Material (der Manatrank färbt es um), die Ecken behalten nur hell und dunkel
function inhalt(p) {
  const C = p.geo.attributes.color; if (!C) return; const c = new THREE.Color(), s = [0, 0, 0]; for (let i = 0; i < C.count; i++) { s[0] += C.getX(i); s[1] += C.getY(i); s[2] += C.getZ(i); } const g = Math.max(...s); c.setRGB(s[0] / g, s[1] / g, s[2] / g);
  const F = new Float32Array(C.count * 3); for (let i = 0; i < C.count; i++) F.fill(Math.min(1, Math.max(C.getX(i), C.getY(i), C.getZ(i)) * 1.15), i * 3, i * 3 + 3);
  p.geo.setAttribute('color', new THREE.BufferAttribute(F, 3)); p.mat.color.copy(c); p.mat.emissive.copy(c).multiplyScalar(0.25);
}
// Einzeln stehende Modelle mit vielen Teilen (Siegel, Runenkreis, Portal …): Die Bewegung steckt in den Ecken (rfmove.js), also passen alle Teile
// eines Stoffs in ein Netz – feste mit der Bewegung „nichts“. Aus 25 Zeichenaufrufen je Siegel werden so sechs.
const RUHE = { rfPiv: [0, 0, 0], rfA: [0, 1, 0, 0], rfB: [0, 0, 0, 0], rfC: [0, 0, 1, 1], rfD: [0, 0, 1, 1] };
function vereine(name) {
  const F = [name, name + '_mittel', name + '_fern'].map(n => lib[n]).filter(Boolean); if (!F.length || F[0].vereint) return; F[0].vereint = true;
  const regt = new Set(); for (const e of F) for (const p of e.parts) if (p.mov) regt.add(p.still || p.mat);   // Stoffe, die in irgendeiner Fassung etwas Bewegtes tragen
  for (const e of F) e.parts = [...new Set(e.parts.map(p => p.still || p.mat))].map(still => einTeil(e.parts.filter(p => (p.still || p.mat) === still), still, regt.has(still)));
}
function einTeil(l, still, mov) {
  if (l.length < 2 && !!l[0].mov === mov) return l[0];
  const namen = new Set(l.flatMap(p => Object.keys(p.geo.attributes))); if (mov) for (const k in RUHE) namen.add(k); let nv = 0, ni = 0; for (const p of l) { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; }
  const geo = new THREE.BufferGeometry(); for (const k of namen) {
      const n = RUHE[k]?.length || Math.max(...l.map(p => p.geo.attributes[k]?.itemSize || 0)), F = new Float32Array(nv * n); let o = 0;
      for (const p of l) { const A = p.geo.attributes[k], c = p.geo.attributes.position.count, leer = RUHE[k] || (k === 'color' ? [1, 1, 1, 1] : [0, 0, 0, 0]); for (let i = 0; i < c; i++) for (let j = 0; j < n; j++) F[(o + i) * n + j] = A && j < A.itemSize ? A.getComponent(i, j) : leer[j]; o += c; }
      geo.setAttribute(k, new THREE.BufferAttribute(F, n)); }
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, q = 0; for (const p of l) { const X = p.geo.index, c = p.geo.attributes.position.count, m = X ? X.count : c; for (let i = 0; i < m; i++) I[q++] = o + (X ? X.getX(i) : i); o += c; }
  geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingBox(); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.15; return { ...l[0], geo, still, mat: mov ? moveMaterial(still) : still, mov: undefined, node: undefined };
}
export function tauscheReifkrone() {
  for (const n of ['Siegel', 'SiegelBruch', 'Runenkreis', 'Schluessel', 'Herzkristall', 'Portal', 'Duenneis', 'Eiszapfen']) vereine('RK_' + n);
  const ok = tauscheHD('RK', (kurz) => OHNE.test(kurz) ? null : kurz === 'Holzstapel' ? ['RF_Holzstapel', 'NZ_Holzstapel'] : (NZ.includes(kurz) ? 'NZ_' : 'RF_') + kurz); if (!ok) return;
  for (const n of Object.keys(lib)) if (n.startsWith('RK_')) for (const p of lib[n].parts) for (const m of [p.mat, p.still]) if (m && /_Eis$/.test(m.name)) eisstoff(m);
  // Beute: eigene Winterfassungen, sofern sie im Kit liegen
  for (const [n, neu] of [['Zauberrolle'], ['Muenze'], ['KeyGold'], ['Trank', 'Beutetrank'], ['Trank_Korken', 'Beutetrank_Korken']]) { const e = lib['RK_' + (neu || n)]; if (e) ersetze(n, e); }
  for (const p of lib.RK_Beutetrank?.parts || []) if (/Inhalt/.test(p.mat.name) && !p.bereit) { p.bereit = true; inhalt(p); }
}
fuerEbene(2, tauscheReifkrone);

// ---- Schneeboden: Windrippeln, Harsch und Körner mit Relief in der Nähe (in der Brille bis 13 m, dafür vor den Füßen feines Korn); der Glitzer der Ebene bleibt
export function schneeboden(sh) {
  sh.uniforms.uDetail = { value: RK.boden }; if (RK.relief) sh.uniforms.uRelief = { value: RK.relief };
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDetail;' + (RK.relief ? ' uniform sampler2D uRelief;' : ''))
    .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= texture2D(uDetail, vMapUv * 85.0).rgb * 1.9 * (0.80 + 0.20 * texture2D(uDetail, vMapUv * 9.3).g * 1.9);');
  // Glitzer als sechsstrahlige Sternchen statt als Quadrate
  sh.fragmentShader = sh.fragmentShader.replace('vec3 cell = floor(vSW * 9.0);', 'vec3 cell = vec3(floor(vSW.xz * 9.0), 7.0);').replace('float glint = step(0.993, h)', `vec2 sq = (fract(vSW.xz * 9.0) - 0.5) * 2.2; float sr = length(sq), sw = atan(sq.y, sq.x) * 3.0 + h * 300.0;   // sechsstrahlig
            float glint = step(0.990, h) * (exp(-sr * 8.0) * 1.6 + smoothstep(1.0, 0.1, sr) * pow(abs(cos(sw)), 18.0))`);
  if (RK.relief) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float weg = length(vViewPosition), nah = 1.0 - smoothstep(${RK.leicht ? '5.0, 13.0' : '6.0, 30.0'}, weg); if (nah > 0.0) { vec2 rn = texture2D(uRelief, vMapUv * 85.0).xy * 2.0 - 1.0; normal = normalize(normal + (viewMatrix * vec4(rn.x, 0.0, -rn.y, 0.0)).xyz * 0.60 * nah);${RK.leicht ? KORN('texture2D(uDetail, vMapUv.yx * 311.0)') : ''} } }`);
}

// ---- Ferne Bergkette: geschichtete Grate mit Schneefeldern statt Kegeln. liste: { x, z, w, h } – ein Netz, Licht macht die Sonne
export function bergkette(liste, r, fein = 1) {
  const nu = Math.round(30 * fein), nv = Math.round(12 * fein), P = [], C = [], I = []; let o = 0;
  for (const { x, z, w, h } of liste) {
    const a = r() * 9, b = r() * 9, c = r() * 9, za = 3 + Math.floor(r() * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const t = j / nv, u = i / nu * Math.PI * 2, grat = Math.abs(Math.sin(u * za / 2 + a + t * 0.8)), rippe = Math.abs(Math.sin(u * (za * 2 + 1) / 2 + b - t * 2.1)), q = (1 - t) ** 1.25, R = w * q * (0.72 + 0.42 * grat + 0.16 * rippe), zack = h * 0.05 * Math.sin(t * 9 + u * 3 + c) * t * (1 - t);
      const y = h * (t + 0.10 * (grat - 0.5) * (1 - t) * t * 4) + zack; P.push(x + Math.cos(u) * R, y + 10, z + Math.sin(u) * R);
      const s = Math.max(0, Math.min(1, (t - 0.30 - 0.24 * (1 - grat) + 0.12 * Math.sin(u * 7 + t * 11 + a)) * 6)), f = 0.86 + 0.16 * rippe; C.push((0.44 + (0.95 - 0.44) * s) * f, (0.52 + (0.97 - 0.52) * s) * f, (0.66 + (1.0 - 0.66) * s) * f);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * (nu + 1) + i; I.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); } o += (nu + 1) * (nv + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---- Wolken am Frosttag: geschlossene Haufen aus dem Kit, Licht und Schatten stecken in den Ecken
export function winterwolken(r, farbe, sonne) {
  if (!hatRK('Wolke_1')) return null; const so = sonne.clone().normalize(), P = [], C = [], I = [], v = new THREE.Vector3(), q = new THREE.Vector3(), c0 = new THREE.Color(farbe); let o = 0;
  for (let i = 0; i < 20; i++) {
    const a = r() * 6.283, d = 170 + r() * 220, s = 2.6 + r() * 2.8, m = lage(Math.cos(a) * d, 78 + r() * 50, Math.sin(a) * d, r() * 6.283, s), g = lib['RK_Wolke_' + (i % 4 + 1)].parts[0].geo, p = werte(g.attributes.position), N = werte(g.attributes.normal), ns = g.attributes.normal.itemSize, J = g.index.array, n = g.attributes.position.count;
    for (let k = 0; k < n; k++) { v.fromArray(p, k * 3).applyMatrix4(m); P.push(v.x, v.y, v.z); q.fromArray(N, k * ns).transformDirection(m); const w = 0.70 + 0.20 * (0.5 + 0.5 * q.dot(so)) + 0.14 * (0.5 + 0.5 * q.y); C.push(Math.min(1, w * c0.r * 0.99), Math.min(1, w * c0.g * 1.01), Math.min(1, w * c0.b * 1.05)); }
    for (let k = 0; k < J.length; k++) I.push(J[k] + o); o += n;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
}
