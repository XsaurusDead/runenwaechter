// Höhlen im Grasland und in der Wüste, sichtbar gemacht (Daten: hoehlenplan.js). Die Formen kommen aus dem Höhlenkit (hoehle.glb: Gänge, Rampen, Kurve, Kammern,
// Hallen); Stein und Kristalle bekommen hier ihren eigenen Stoff: im Grasland graubrauner Fels mit Moos und Erdboden, in der Wüste geschichteter Sandstein mit Sand.
// Das Licht der Lampen, Pilze und Kristalle ist je Ecke eingebacken (kostet in der Brille nichts). Wer hinabsteigt, lässt Sonne und Nebel hinter sich; ganz
// unten wird draußen nichts gezeichnet, von draußen nichts von unten.
import * as THREE from 'three';
import { lib, StaticBatch } from './assets.js';
import { bild } from './hd.js';
import { mtxS } from './ice2.js';
import { bogen } from './grottenbau.js';
import { fugen, manschette } from './grotte2.js';
import { DG } from './duenenglanz.js';
import { LUFT } from './luft.js';

const PI = Math.PI, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const B = { leicht: false, 1: null, 4: null };
export async function ladeHoehle(ebene, loadKit, leicht) {
  B.leicht = !!leicht; const m = leicht ? '_mobil' : '';
  try { if (!lib.HO_Hoehlengang) await loadKit(`assets/hoehle${m}.glb`); } catch (e) { console.warn('Höhlenkit fehlt:', e); return; }
  if (ebene === 1 && !B[1]) { const [fels, boden] = await Promise.all([bild(`assets/erzherz/EH_Fels${m}.jpg`), bild(`assets/erzherz/EH_Boden${m}.jpg`)]); B[1] = { fels, boden, mf: 0.40, mb: 0.29 }; }
}
const ART = {
  1: { fels: [0.205, 0.180, 0.150], fels2: [0.120, 0.112, 0.104], boden: [0.150, 0.105, 0.066], belag: [0.085, 0.165, 0.045], a: 0x6affc0, b: 0xffc05a, nebel: 0x0b2019, licht: 0xa8e0c0, erde: 0x5a5a3c, weit: 58 },
  4: { fels: [0.46, 0.285, 0.145], fels2: [0.27, 0.145, 0.072], boden: [0.56, 0.385, 0.200], belag: [0.50, 0.335, 0.170], a: 0xffc04a, b: 0xff6a4a, nebel: 0x2a1609, licht: 0xffd8a4, erde: 0x8a5c34, weit: 62 },
};

// Fels: Bild von drei Seiten in Weltmaßen, Ton nach Lage (Boden, Moos oder Sand obenauf, Schichten), dazu das eingebackene Licht
function felsstoff(ebene) {
  const A = ART[ebene], T = ebene === 1 ? B[1] : { fels: DG.fels, boden: DG.sand, mf: 0.52, mb: 0.52 }, m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), v3 = (a) => `vec3(${a.map(x => x.toFixed(4)).join(', ')})`;
  m.name = 'Hoehlenfels'; m.userData.shared = false;
  const licht = (sh, bild) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLicht; varying vec3 vLi; varying vec3 vWo; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLi = aLicht; vWo = position; vWn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLi; varying vec3 vWo; varying vec3 vWn; uniform sampler2D uFels; uniform sampler2D uBoden;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vLi;');
    if (!bild) return; sh.uniforms.uFels = { value: T.fels }; sh.uniforms.uBoden = { value: T.boden };
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 n = normalize(vWn), a = abs(n); if (!gl_FrontFacing) n = -n; vec2 q = a.y > 0.66 ? vWo.xz : a.x > a.z ? vWo.zy : vWo.xy;
    vec3 f = texture2D(uFels, q / 4.6).rgb / ${T.mf.toFixed(2)}; float grob = texture2D(uFels, q.yx / 17.0 + 0.31).g / ${T.mf.toFixed(2)}, fleck = texture2D(uFels, vWo.xz / 11.0 + vWo.y * 0.05).g / ${T.mf.toFixed(2)};
    f = f * f * (0.55 + 0.45 * grob); vec3 ton = ${ebene === 1 ? `mix(${v3(A.fels2)}, ${v3(A.fels)}, clamp(grob * 0.9 - 0.2, 0.0, 1.0))` : `mix(${v3(A.fels2)}, ${v3(A.fels)}, 0.5 + 0.5 * sin(vWo.y * 3.1 + grob * 2.4 + sin(vWo.x * 0.21 + vWo.z * 0.17) * 1.6))`} * f;
    vec3 b = texture2D(uBoden, vWo.xz / 3.4).rgb / ${T.mb.toFixed(2)}; float oben = smoothstep(0.80, 0.95, n.y), belag = smoothstep(0.30, 0.62, n.y + (fleck - 1.0) * 0.55);
    ton = mix(ton, ${v3(A.belag)} * (0.45 + 0.55 * f), belag * ${ebene === 1 ? '0.88' : '0.6'}); ton = mix(ton, mix(${v3(A.boden)}, ${v3(A.belag)}, ${ebene === 1 ? 'smoothstep(1.02, 1.28, fleck) * 0.8' : '0.25'}) * b * b, oben);
    diffuseColor.rgb *= ton; }`);
  };
  if (!T?.fels || !T.boden) { m.color.setRGB(...A.fels); m.onBeforeCompile = (sh) => licht(sh, false); m.customProgramCacheKey = () => 'hoehlenfels0'; return m; }
  m.onBeforeCompile = (sh) => licht(sh, true); m.customProgramCacheKey = () => 'hoehlenfels' + ebene; return m;
}
function kristallstoff() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.name = 'Hoehlenkristall'; m.userData.shared = false;
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float rand = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vColor * (0.42 + 0.95 * rand * rand) + vec3(0.25) * pow(rand, 5.0); }'); };
  m.customProgramCacheKey = () => 'hoehlenkristall'; return m;
}

// Mehrere Teile eines Bausteins in Weltlage zu einem Netz; art: 0 Fels, 1 Kristall
const N3 = new THREE.Matrix3(), V = new THREE.Vector3();
function netz(name, M, kristall, farben) {
  const P = [], N = [], C = [], I = []; N3.getNormalMatrix(M); const dreh = M.determinant() < 0;
  for (const p of lib[name]?.parts || []) { const n = (p.still || p.mat).name, k = /Aqua|Lila|Fenster|Flamme|Glut/.test(n); if (k !== kristall) continue; const a = p.geo.attributes, b0 = P.length / 3, I0 = p.geo.index, f = /Lila|Glut|Flamme/.test(n) ? farben?.[1] : farben?.[0];
    for (let i = 0; i < a.position.count; i++) { V.fromBufferAttribute(a.position, i).applyMatrix4(M); P.push(V.x, V.y, V.z); V.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize(); N.push(V.x, V.y, V.z); if (kristall) C.push(f.r, f.g, f.b); }
    for (let i = 0; i < I0.count; i += 3) I.push(b0 + I0.getX(i), b0 + I0.getX(i + (dreh ? 2 : 1)), b0 + I0.getX(i + (dreh ? 1 : 2))); }
  if (!I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (kristall) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const F = new THREE.Color();
function belichte(g, L) {   // eingebackenes Licht: jede Quelle mit Reichweite r, weich um die Kante
  const p = g.attributes.position.array, n = g.attributes.normal.array, z = p.length / 3, A = new Float32Array(z * 3); g.computeBoundingSphere(); const S = g.boundingSphere, nah = L.filter(l => Math.hypot(l.x - S.center.x, l.y - S.center.y, l.z - S.center.z) < S.radius + l.r);
  for (const l of nah) { F.set(l.c); const r2 = l.r * l.r; for (let i = 0; i < z; i++) { const dx = l.x - p[i * 3], dy = l.y - p[i * 3 + 1], dz = l.z - p[i * 3 + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue; const d = Math.sqrt(d2) + 1e-4, w = 1 - d2 / r2, k = l.k * 2.1 * w * w / (1 + d2 * 0.05) * (0.3 + 0.7 * Math.max(0, Math.abs((dx * n[i * 3] + dy * n[i * 3 + 1] + dz * n[i * 3 + 2]) / d))); A[i * 3] += F.r * k; A[i * 3 + 1] += F.g * k; A[i * 3 + 2] += F.b * k; } }
  g.setAttribute('aLicht', new THREE.BufferAttribute(A, 3)); return g;
}
// Netz aus Reihen von Punkten [x, y, z] (Karte der Höhle)
function reihen(G, R, runter = false) {
  const n = R[0].length, P = [], I = []; for (const r of R) for (const [x, y, z] of r) { const [a, b] = G.toW(x, z); P.push(a, G.y0 + y, b); }
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; runter ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export class Hoehle {
  // o: { group (Welt), scene, mood: { sun, hemi }, feuer: Punktlicht, das unten mitwandert, tor: Farbe des Tageslichts }
  constructor(L, o) {
    const G = this.G = L.grotte, E = G.ebene, A = ART[E]; this.L = L; Object.assign(this, o); this.A = A; this.k = 0; this.nah = false; this.raus = [];
    const wurzel = this.gruppe = new THREE.Group(); wurzel.name = 'hoehle'; o.group.add(wurzel); this.innen = new THREE.Group(); this.vorn = new THREE.Group(); this.anfang = new THREE.Group(); wurzel.add(this.innen, this.vorn, this.anfang);
    const fels = this.fels = felsstoff(E), glas = this.glas = kristallstoff(), FA = [new THREE.Color(A.a), new THREE.Color(A.b)], li = G.licht; this.stufe = [];
    const setze = (n, x, z, y, rot, sx = 1, sy = 1, sz = 1) => {
      const [a, b] = G.toW(x, z), M = mtxS(a, G.y0 + y, b, G.rot + rot, sx, sy, sz), q = { x: a, z: b, r: 0, nah: [], fern: [], vorn: Math.hypot(a - G.eingaenge[0].x, b - G.eingaenge[0].z) < 45 }, ziel = q.vorn ? this.anfang : this.innen;   // der Anfang des Gangs steht immer: Von weitem sähe man sonst durch das Tor den Himmel
      for (const [s, l] of [['', q.nah], ['_fern', q.fern]]) for (const kr of [false, true]) { const g = netz('HO_' + n + s, M, kr, FA); if (!g) continue; if (kr) g.computeBoundingSphere(); else belichte(g, li); q.r = Math.max(q.r, g.boundingSphere.radius); const m = new THREE.Mesh(g, kr ? glas : fels); m.matrixAutoUpdate = false; m.visible = false; l.push(m); ziel.add(m); }
      this.stufe.push(q); };
    const ende = (x, z, y, w, s) => setze('Hoehlenende', x, z, y, w + PI, s, s, s), ringe = []; let nr = 0;
    for (const t of G.teile) { nr++; if (t.n === null) continue; const s = t.s || 1;
      if (t.art === 'gang') setze('Hoehlengang', t.x, t.z, t.y + 0.012, t.rot + (nr % 2 ? PI : 0), 1, 1, t.L / 8);
      else if (t.art === 'rampe') setze('Hoehlenrampe', t.x, t.z, t.y, t.rot, 1, 1, (t.L || 10) / 10);
      else if (t.art === 'kurve') setze('Hoehlenkurve', t.x, t.z, t.y, t.rot);
      else { const h = t.art === 'halle', tor = h ? 11.5 * s : 7; setze(h ? 'Hoehlenhalle' : 'Hoehlenkammer', t.x, t.z, t.y, t.rot, s, s, s); for (const w of t.zu) ende(t.x + Math.sin(w) * tor, t.z + Math.cos(w) * tor, t.y, w, s); if (h && s > 1) for (const w of t.aus) ringe.push([t.x + Math.sin(w) * tor, t.z + Math.cos(w) * tor, t.y, w, s]); } }
    const eigen = (g, ziel, l = li) => { const m = new THREE.Mesh(belichte(g, l), fels); m.matrixAutoUpdate = false; ziel.add(m); return m; };
    // Ringe zwischen großer Halle und schmalem Gang
    for (const [x, z, y, w, s] of ringe) { const n = 28, U = bogen(n, 4.62, 3.96), O = bogen(n, 4.7 * s + 0.8, 4.0 * s + 0.5), c = Math.cos(w), d = Math.sin(w), R = []; for (let k = 0; k <= 4; k++) R.push(U.map(([a, b], i) => { const t = k / 4, u = a + (O[i][0] - a) * t, v = b + (O[i][1] - b) * t, tief = -0.05 - 0.6 * Math.sin(t * PI) * (0.7 + 0.3 * Math.sin(i * 1.7 + k)); return [x + u * c + tief * d, y + v - 0.04, z - u * d + tief * c]; })); eigen(reihen(G, R), this.innen); }
    // Hinter jeder Fuge zwischen zwei Bausteinen liegt eine Manschette aus Fels, damit nirgends ein Schlitz ins Leere bleibt
    { const P = [], N = [], I = []; for (const f of fugen(G.teile)) for (const R of manschette(f, bogen(28, 4.62, 3.96))) { const g = reihen(G, R), b = P.length / 3; for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); for (const v of g.index.array) I.push(v + b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); eigen(g, this.innen).name = 'Fugen'; }
    // Felstor im Hang: innen das Profil des Gangs, nach außen immer gröberer Stein; unten ein Streifen Boden bis zur Schwelle
    { const n = 34, ZE = G.ein[0][1], T = [[4.62, 3.96, -3.05, 0], [4.7, 4.0, -2.2, 0.05], [4.75, 4.05, -1.0, 0.1], [5.0, 4.3, -0.15, 0.18], [6.2, 5.0, 0.25, 0.4], [8.2, 6.0, -0.1, 0.6], [10.4, 7.0, -1.0, 0.8], [12.4, 7.9, -2.3, 0.9], [14.2, 8.5, -4.0, 0.8], [15.4, 8.3, -6.2, 0.4]], h = (a, b, c) => Math.sin(a * 1.7 + b * 2.3) * 0.5 + Math.sin(a * 0.9 - c * 2.9 + 1.3) * 0.35 + Math.sin(b * 3.1 + c * 1.3 + a * 2.6) * 0.3;
      const R = T.map(([w, hh, z, u], j) => bogen(n, w, hh, -0.0).map(([x, y], i) => { const g = h(i * 0.55, j * 0.9, E), rand = Math.min(1, Math.min(i, n - i) / 3), dx = Math.sign(x) * u * 0.5 * g, dy = u * 0.55 * g * rand; return [x + dx, (i === 0 || i === n ? -0.7 : y) + dy, ZE + z + u * 0.6 * h(j * 0.8 + 3, i * 0.42, 2)]; }));
      this.torNetz = eigen(reihen(G, R), this.vorn); this.torNetz.name = 'Hoehlentor';
      const S = []; for (let j = 0; j <= 7; j++) { const z = 1.5 + j * 0.6; S.push(Array.from({ length: 9 }, (_, i) => [(i / 8 - 0.5) * 6.8, z < 1.9 ? -0.12 : z < 4.2 ? 0.02 : -0.22 * (z - 4.2) / 0.6, z])); } eigen(reihen(G, S), this.vorn).name = 'Hoehlenschwelle'; }
    // Einrichtung: drinnen und vor dem Tor getrennt, damit das Tor auch von fern Schmuck hat
    for (const [draussen, ziel] of [[false, this.innen], [true, this.vorn]]) { const bau = new StaticBatch({ stufen: B.leicht ? [10, 24, 50, 90] : [20, 48, 90], stumm: true }); for (const s of G.statics) if (!!s.draussen === draussen) { if (!lib[s.n]) { this.fehlt ||= []; this.fehlt.push(s.n); continue; } const k = s.s || 1; bau.add(s.n, mtxS(s.x, s.y, s.z, s.rot, k, k, k), 'h' + Math.floor(s.x / 24) + ',' + Math.floor(s.z / 24)); } const g = new THREE.Group(); ziel.add(g); bau.build(g); }
    if (this.fehlt) console.warn('Höhle: Bausteine fehlen', [...new Set(this.fehlt)].join(', '));
    // Tageslicht im Tor, von unten gesehen
    this.tag = { k: { value: 0 }, c: { value: new THREE.Color(o.tor ?? 0xffffff) } }; const TB = bogen(24, 4.75, 4.05);
    const m = this.tuer = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(TB.map(q => new THREE.Vector2(...q)))), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: this.tag, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 vP; void main(){ float d = length((vP - vec2(0.0, 1.9)) * vec2(0.42, 0.46)); gl_FragColor = vec4(c * mix(1.0, 0.55, smoothstep(0.2, 1.05, d)), k);\n#include <colorspace_fragment>\n}' }));
    { const e = G.eingaenge[0], [x, z] = e.toW(0, -2.7); m.position.set(x, G.y0, z); m.rotation.y = G.rot; m.renderOrder = 3; m.visible = false; wurzel.add(m); }
    this.C = { nebel: new THREE.Color(A.nebel), oben: new THREE.Color(A.licht), unten: new THREE.Color(A.erde) }; this.lampen = li.filter(l => l.k >= 1.2); this.alt = null;
    const N = o.scene.fog; this.basis = { c: N.color.clone(), n: N.near, f: N.far };
  }
  // zu Beginn von world.update(): was die Höhle verstellt hat, kommt zurück (Stimmungen rechnen mit ihren eigenen Werten weiter)
  vor() {
    for (const m of this.raus) m.visible = true; this.raus.length = 0; const a = this.alt; if (!a) return; this.alt = null; const { sun, hemi } = this.mood, n = this.scene.fog, f = this.feuer;
    sun.intensity = a.sun; hemi.intensity = a.hemi; hemi.color.copy(a.ho); hemi.groundColor.copy(a.hu); if (f) { f.position.copy(a.fp); f.color.copy(a.fc); f.intensity = a.fi; f.distance = a.fd; }
  }
  // am Ende von world.update()
  nach(dt, t, cam) {
    const G = this.G, e = G.eingaenge[0], ab = Math.hypot(cam.x - e.x, cam.z - e.z), drin = cam.y < G.y0 + 6 && G.abstand(cam.x, cam.z) < 1.5, k = this.k = drin ? G.tiefe(cam.x, cam.z) : 0;
    this.nah = drin || ab < 34; this.innen.visible = this.nah; this.vorn.visible = k < 0.985; this.tuer.visible = k > 0.3; this.tag.k.value = Math.min(1, Math.max(0, (k - 0.3) / 0.6));
    if (this.nah) for (const q of this.stufe) { const d = Math.hypot(cam.x - q.x, cam.z - q.z) - q.r, n = d < 42; for (const m of q.nah) m.visible = n; for (const m of q.fern) m.visible = !n; } else if (this.wn !== false) for (const q of this.stufe) if (q.vorn) { for (const m of q.nah) m.visible = false; for (const m of q.fern) m.visible = true; }
    this.wn = this.nah;
    const S = this.basis, N = this.scene.fog; this.nebel ||= { c: S.c.clone(), n: S.n, f: S.f };
    if (k <= 0) { S.bg = null; S.c.copy(this.nebel.c); S.n = this.nebel.n; S.f = this.nebel.f; if (!S.fremd && this.war) { N.color.copy(S.c); N.near = S.n; N.far = S.f; } this.war = false; return; }
    this.war = true; for (const i of [3, 10, 19, 23]) LUFT[i] *= 1 - k;   // Sonnenglut, Bodennebel und Wolkenschatten gehören nach draußen
    const { sun, hemi } = this.mood, C = this.C, f = this.feuer, f1 = f?.position;
    this.alt = { sun: sun.intensity, hemi: hemi.intensity, ho: hemi.color.clone(), hu: hemi.groundColor.clone(), fp: f1?.clone(), fc: f?.color.clone(), fi: f?.intensity, fd: f?.distance };
    sun.intensity *= 1 - k; hemi.intensity += ((B.leicht ? 1.05 : 0.95) - hemi.intensity) * k; hemi.color.lerp(C.oben, k); hemi.groundColor.lerp(C.unten, k); S.bg = k > 0.9 ? C.nebel : null;
    S.c.copy(this.nebel.c).lerp(C.nebel, k); S.n = this.nebel.n + (8 - this.nebel.n) * k; S.f = this.nebel.f + (this.A.weit - this.nebel.f) * k; if (!S.fremd) { N.color.copy(S.c); N.near = S.n; N.far = S.f; }
    // Das eine Punktlicht der Ebene steht unten bei der nächsten Lampe: Figuren und Dinge bekommen warmes Licht
    if (f && k > 0.4) { let b = null, bd = 1e9; for (const l of this.lampen) { const d = Math.hypot(l.x - cam.x, l.z - cam.z) + Math.abs(l.y - cam.y) * 0.5; if (d < bd) { bd = d; b = l; } } if (b) { f.position.set(b.x, b.y, b.z); f.color.set(b.c); f.distance = b.r * 1.3; f.intensity = 9 * b.k * k * (0.94 + 0.06 * Math.sin(t * 9 + b.x)); } }
    if (k > 0.985) for (const m of this.group.children) if (m !== this.gruppe && m.visible && !m.isLight && !(m.userData.mitLicht ??= !!m.getObjectByProperty('isLight', true))) { m.visible = false; this.raus.push(m); }
  }
}
export const hoehleDa = () => !!lib.HO_Hoehlengang;
