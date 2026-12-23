// Mondschloss: hochaufgelöste Einrichtung für das Magierschloss (Kits mondschloss.glb und mondschloss_mobil.glb).
// Jeder Baustein heißt wie der bisherige, nur mit MO_ davor, und hat denselben Ursprung, dieselbe Größe und Blickrichtung.
// Fehlt das Kit, bleibt alles beim Alten: hub.js fragt überall mit hat(name) nach und baut sonst wie bisher.
import * as THREE from 'three';
import { feuerFuer } from './feuer.js';
import { moveMaterial } from './rfmove.js';
import { lib, buendeln, instanzMat } from './assets.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const hat = (name) => !!lib['MO_' + name];
// Fernstufen (mondschloss_fern.bin, …_mobil_fern.bin): je Teil zwei kürzere Dreieckslisten auf denselben Ecken, für Möbel ab 6,5 m und ab 11 m Entfernung (cells.js).
// Aufbau: Länge des Kopfs, Kopf als JSON [[Baustein, Teil, Ecken, Indizes, Anfang 1, Länge 1, Anfang 2, Länge 2], …], dann 16-Bit-Indizes. Passt etwas nicht, bleibt das Teil fein.
export async function fernstufen(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), I = new Uint16Array(b, 4 + n);
  for (const [name, i, ecken, zahl, a1, l1, a2, l2, a3, l3] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { const U = lib[name]?.luecken, g = U?.includes(i) ? null : lib[name]?.parts[U ? i - U.filter(q => q < i).length : i]?.geo; if (!g || g.attributes.position.count !== ecken || g.index?.count !== zahl) continue;
    if (a1 >= 0) g.userData.fern = [I.subarray(a1, a1 + l1), I.subarray(a2, a2 + l2)]; if (l3) g.userData.weit = I.subarray(a3, a3 + l3); }   // weit: dritte Stufe (tools/assets/weitstufe.mjs)
}
// Zusatzkits kommen ohne Bilder: ihre Teile bekommen die Stoffe des Hauptkits (gleicher Name, bewegt oder fest)
export async function zusatz(loadKit, url) {
  const vor = new Set(Object.values(lib)), stoff = new Map(), key = (p) => (p.still || p.mat).name + '|' + !!p.mov;
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('MO_')) for (const p of e.parts) if (!stoff.has(key(p))) stoff.set(key(p), p);
  await loadKit(url);
  for (const [n, e] of Object.entries(lib)) if (n.startsWith('MO_') && !vor.has(e)) for (const p of e.parts) { let q = stoff.get(key(p)); if (!q) { const w = stoff.get((p.still || p.mat).name + '|' + !p.mov); if (w) { const s = w.still || w.mat; q = { mat: p.mov ? moveMaterial(s) : s, still: s }; stoff.set(key(p), q); } } if (q) { p.mat = q.mat; if (p.still) p.still = q.still || q.mat; } }
}
// mondschloss_mobil_plus.glb: Bausteine, denen die leichte Fassung zu viel weggenommen hatte (Fassreifen, Bücher, Rahmenecken, Kopf des Händlers)
export async function ladeMondschloss(loadKit, leicht) {
  const u = 'assets/mondschloss' + (leicht ? '_mobil' : '');
  try { await loadKit(u + '.glb'); } catch (e) { console.warn('Mondschloss-Kit fehlt, das Schloss bleibt beim alten Bausatz', e); return; }
  for (const z of leicht ? ['assets/mondschloss_extra.glb', 'assets/mondschloss_mobil_plus.glb'] : ['assets/mondschloss_extra.glb']) await zusatz(loadKit, z).catch(e => console.warn('Zusatz fehlt:', z, e));
  await fernstufen(u + '_fern.bin').catch(e => console.warn('Fernstufen des Schlosses fehlen, alles bleibt fein', e)); await feuerFuer('MO', leicht);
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
// Farbton aus { Materialname: Farbe }, wie ihn put() im Schloss übergibt
export const tonAus = (tints) => tints ? Object.values(tints)[0] : null;

// ---- Baustein als eigene Gruppe, die das Spiel selbst bewegt (fliegendes Buch, Luftschiff, Lichterkranz, Händler).
// rfmove.js würfelt den Takt sonst aus dem Standort; wandert der Drehpunkt, würde er springen. Ein negativer Maßstab (rfD.w) schaltet das ab.
// wahl: nur diese Teile nehmen
export function gruppe(name, { ton = null, takt = 0, wahl = null } = {}) {
  const g = new THREE.Group(); g.name = 'MO_' + name;
  for (const p of teile(name, ton)) {
    if (wahl && !wahl(p)) continue;
    let geo = p.geo;
    if (geo.attributes.rfD) { geo = geo.clone(); const A = geo.attributes.rfD, D = new Float32Array(A.count * 4); for (let i = 0; i < A.count; i++) { D[i * 4] = A.getX(i) + takt; D[i * 4 + 1] = A.getY(i); D[i * 4 + 2] = A.getZ(i); D[i * 4 + 3] = -1; } geo.setAttribute('rfD', new THREE.BufferAttribute(D, 4)); geo.userData = {}; }
    const m = new THREE.Mesh(geo, p.mat); m.frustumCulled = !geo.attributes.rfD; g.add(m);
  }
  buendeln(g); for (const m of g.children) if (m.geometry.attributes.rfD) m.frustumCulled = false;
  return g;
}

// ---- Balken zwischen zwei Punkten mit einem Baustein, der in x (Handlauf, 1 m) oder z (Deckenbalken, 2,4 m) liegt; oben bleibt oben
export function zwischen(a, b, laenge, achse = 'x', sy = 1, sq = 1) {
  const d = b.clone().sub(a), l = d.length(); d.normalize(); const q = V(0, 1, 0).cross(d).normalize(), o = d.clone().cross(q);
  const B = achse === 'x' ? new THREE.Matrix4().makeBasis(d, o, q.negate()) : new THREE.Matrix4().makeBasis(q, o, d);
  if (B.determinant() < 0) B.scale(V(1, 1, achse === 'x' ? -1 : 1));
  B.scale(achse === 'x' ? V(l / laenge, sy, sq) : V(sq, sy, l / laenge)); return B.setPosition(a.clone().add(b).multiplyScalar(0.5));
}

// ---- Bilderrahmen: vier Leisten, vier Ecken für ein Bild von w × h Metern (m = Lage der Bildmitte)
export function rahmen(batch, m, w, h, chunk) {
  const setz = (name, x, y, k, sx = 1) => lege(batch, name, new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().compose(V(x, y, 0.014), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), k * Math.PI / 2), V(sx, 1, 1))), chunk);
  setz('Bilderrahmen_Leiste', 0, -h / 2 - 0.04, 0, w); setz('Bilderrahmen_Leiste', w / 2 + 0.04, 0, 1, h); setz('Bilderrahmen_Leiste', 0, h / 2 + 0.04, 2, w); setz('Bilderrahmen_Leiste', -w / 2 - 0.04, 0, 3, h);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], k) => setz('Bilderrahmen_Ecke', x * (w / 2 + 0.04), y * (h / 2 + 0.04), k));
}

// ---- Teppich: passender Baustein zum Seitenverhältnis, auf das gewünschte Maß gezogen (w in x, l in z)
const TEPPICHE = [['Teppich_Gross', 3.0, 6.0], ['Teppich_Kamin', 2.7, 3.0], ['Teppich_Laeufer', 2.0, 3.6]];
export function teppich(batch, w, l, m, chunk, ton) {
  const [n, a, b] = TEPPICHE.reduce((x, y) => Math.abs(Math.log(y[2] / y[1] * w / l)) < Math.abs(Math.log(x[2] / x[1] * w / l)) ? y : x);
  lege(batch, n, m.clone().scale(V(w / a, 1, l / b)), chunk, ton);
}

// Einzelne Teile eines Bausteins um einen Drehpunkt bewegen (Arm, Türflügel)
function gelenk(name, wahl, x, y, z) { const g = new THREE.Group(), k = gruppe(name, { wahl }); g.position.set(x, y, z); k.position.set(-x, -y, -z); g.add(k); return g; }

// ---- Händler: Körper und Kopf getrennt, damit er dem Spieler nachschaut (gleiche Schnittstelle wie makeWizard).
// Clip „Winken“ des Pakets: Drehung des linken Arms, alle 0,15 s ein Wert (Quaternion mal 100). Er winkt, wenn jemand in den Laden kommt.
const WINKEN = [[0, 0, 0, 100], [-8, 0, -2, 100], [-28, 2, -5, 96], [-60, 8, -10, 79], [-73, 12, -11, 67], [-76, 12, -10, 63], [-77, 6, -5, 64], [-76, 11, -9, 63], [-74, 20, -16, 62], [-74, 22, -18, 61], [-75, 16, -13, 63], [-77, 5, -4, 64], [-76, 7, -6, 64], [-75, 16, -13, 63], [-74, 22, -18, 61], [-75, 16, -13, 63], [-76, 7, -6, 64], [-77, 5, -4, 64], [-76, 11, -9, 63], [-75, 17, -14, 62], [-73, 12, -11, 67], [-60, 8, -10, 79], [-28, 2, -5, 96], [-8, 0, -2, 100], [0, 0, 0, 100]].map(q => new THREE.Quaternion(...q).normalize());
export function macheHaendler() {
  const links = (p) => p.node === 'MO_Haendler_Arm_L', root = new THREE.Group(), body = gruppe('Haendler_Koerper', { wahl: p => !links(p) }), arm = gelenk('Haendler_Koerper', links, -0.19, 1.372, 0), head = gruppe('Haendler_Kopf'), tmp = V();
  let wink = 99, ruhe = 0, nahe = false;
  head.position.y = 1.5; body.add(arm); root.add(body, head); root.scale.setScalar(0.98);
  return {
    root, head, arm, winke() { wink = 0; },
    update(dt, t, ziel) {
      body.rotation.z = Math.sin(t * 1.1) * 0.012; body.scale.y = 1 + Math.sin(t * 1.7) * 0.005; head.position.y = 1.5 * body.scale.y; head.position.x = -Math.sin(body.rotation.z) * 1.5;
      let yaw = Math.sin(t * 0.4) * 0.15, pitch = 0, weit = 99;
      if (ziel) { root.worldToLocal(tmp.copy(ziel)); weit = Math.hypot(tmp.x, tmp.z); yaw = THREE.MathUtils.clamp(Math.atan2(tmp.x, tmp.z), -1.0, 1.0); pitch = THREE.MathUtils.clamp(-Math.atan2(tmp.y - 1.63, weit), -0.4, 0.4); }
      if (weit < 6.5) { if (!nahe && t > ruhe) { wink = 0; ruhe = t + 25; } nahe = true; } else if (weit > 7.5) nahe = false;
      wink += dt; const f = wink / 0.15, i = Math.floor(f); if (i < WINKEN.length - 1) arm.quaternion.slerpQuaternions(WINKEN[i], WINKEN[i + 1], f - i); else arm.quaternion.identity();
      const k = Math.min(1, dt * 4); head.rotation.y += (yaw - head.rotation.y) * k; head.rotation.x += (pitch - head.rotation.x) * k;
    },
    dispose() { root.removeFromParent(); },
  };
}

// ---- Rollleitern (Clip „Rollen“): alle zusammen ein Aufruf je Teil. Ab und zu gleitet eine wie von Geisterhand am Regal entlang, nie dicht am Spieler.
// liste: [{ a, y, m, col }] – Winkel, Stockwerk, Lage in Ruhe, Kreis der Kollision; R: Radius der Laufbahn, F: Radius der Füße
export function macheLeitern(liste, R, F) {
  const root = new THREE.Group(), rad = 0.053, je = [], weg = liste.map(() => 0), M = new THREE.Matrix4(), D = new THREE.Matrix4(), W = new THREE.Matrix4(), T = new THREE.Matrix4();
  for (const p of teile('Rollleiter')) { const n = /_RadL$/.test(p.ast) ? 2 : /_RadR$/.test(p.ast) ? 0 : 1; if (!n) continue; const im = new THREE.InstancedMesh(p.geo, instanzMat(p.mat), liste.length * n); im.frustumCulled = false; root.add(im); je.push([im, n]); }
  const stelle = (i) => {
    const l = liste[i], w = weg[i]; M.multiplyMatrices(D.makeRotationY(-w / R), l.m); W.makeTranslation(-0.26, rad, 0.75).multiply(T.makeRotationZ(-w / rad)).multiply(T.makeTranslation(0.26, -rad, -0.75));
    for (const [im, n] of je) { if (n === 1) im.setMatrixAt(i, M); else for (let k = 0; k < 2; k++) im.setMatrixAt(i * 2 + k, D.multiplyMatrices(M, T.makeTranslation(k * 0.52, 0, 0)).multiply(W)); im.instanceMatrix.needsUpdate = true; }
    if (l.col) { l.col.x = Math.cos(l.a + w / R) * F; l.col.z = Math.sin(l.a + w / R) * F; }
  };
  liste.forEach((_, i) => stelle(i)); let i = -1, von = 0, nach = 0, zeit = 0, dauer = 1, pause = 6;
  return { root, weg, update(dt, cam) {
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
