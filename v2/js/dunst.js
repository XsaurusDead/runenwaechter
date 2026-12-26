// Weicher Rauch und Dampf: Schornsteine, Kochtöpfe, Weihrauch, heiße Quellen.
// Die Kits bringen dafür feste weiße Kügelchen mit, die wie schwebende Eier aussehen; assets.js lässt sie bei diesen Bausteinen weg (KUGELDAMPF).
// Stattdessen steigen hier weiche Punkte auf: ein Zeichenaufruf je Ebene, bewegt werden nur die nächsten Quellen.
import * as THREE from 'three';
import { GLOW } from './fx.js';
import { bild } from './himmel.js';

// Name -> [x, y, z im Baustein, Steighöhe, Größe, Deckkraft, Sichtweite]
const QUELLEN = {
  Pilzhaus: [-0.85, 3.8, -0.42, 4.2, 1.3, 0.8, 90], Blockhuette: [1.25, 5.1, -0.75, 6, 1.9, 0.85, 130], Jagdhuette: [0, 6.05, -3.39, 6, 1.9, 0.85, 130], Eisfischerhuette: [0.62, 3.25, -0.55, 3, 0.9, 0.75, 80], Frostmammut: [0.05, 0.62, 2.62, 0.9, 0.7, 0.5, 30], Schlafhund: [0.20, 0.20, 0.38, 0.5, 0.35, 0.4, 16], Koboldtuer: [-0.42, 1.5, -0.25, 0.9, 0.3, 0.55, 16],
  Kochtopf: [0, 1.02, 0, 1.3, 0.5, 0.6, 22], Quelle: [0, 0.3, 0, 1.7, 1.6, 0.42, 40], Weihrauch: [0, 1.72, 0, 1.5, 0.34, 0.75, 18], Opfertisch: [0.45, 1.05, 0.2, 0.9, 0.24, 0.6, 14],
  Schmiede: [-1.35, 6.3, -1.6, 5, 1.6, 0.85, 110], Wassermuehle: [-1.45, 7.35, -1.2, 6, 1.8, 0.85, 130], Felswasserfall: [0, 0.45, 0.6, 1.5, 2.4, 0.6, 60], Bauernkueche: [-1.22, 1.06, -0.02, 0.9, 0.36, 0.5, 14], Badezuber: [0, 0.6, 0, 0.9, 0.8, 0.35, 16], Marktstand_Brot: [0, 1.05, 0.3, 0.6, 0.45, 0.4, 14],
  Hochofen: [0, 11.1, -1.9, 7, 2.6, 0.85, 90], Dampfkessel: [3.35, 9.1, 0, 5, 1.8, 0.8, 80], Runenamboss: [1.75, 5.35, -0.1, 3, 1.0, 0.7, 50], Quellkopf: [0, 0.7, 0.75, 1.3, 2.4, 0.5, 50], Giesserei: [0.4, 1.0, 0.3, 2.6, 1.6, 0.35, 40],
  Sandfall: [0, 0.6, 0, 2.4, 3.8, 0.6, 70],
  HausA: [1.5, 9.1, -1.2, 7, 2.1, 0.85, 150], HausB: [2.0, 9.5, -0.9, 7, 2.1, 0.85, 150], HausC: [-1.0, 11.9, -1.0, 7, 1.9, 0.85, 150], HausD: [-1.0, 8.4, -1.0, 8, 2.4, 0.9, 150],
};
const FARBE = { 1: 0xe2dfda, 2: 0xb9c6d6, 3: 0xa8a098, 4: 0xe6d8c0 };
const TOENUNG = { nacht: 0x7e86a4, gewitter: 0x767c86, herbst: 0xd6c0b2, polarnacht: 0x62739c, finsternis: 0x5e5a90, schneesturm: 0xaab4c2, sternenhoehle: 0x5f6aa8, glutsand: 0xc99a78, sandsturm: 0xcdb28c };   // Rauch leuchtet nicht: im Dunkeln dunkler

// Weiche Punkte mit eigener Größe und Deckkraft je Punkt
export function softPoints(n, color, size, blending = THREE.NormalBlending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('al', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('ps', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.PointsMaterial({ color, size, map: GLOW, transparent: true, depthWrite: false, blending });
  const D = bild('dunst');   // mit Himmelsbildern: echte Schwaden statt runder Tupfen, jeder Punkt mit eigenem Ausschnitt, der sich dreht und zum Rand hin ausfranst
  m.onBeforeCompile = (sh) => {
    if (D) { sh.uniforms.dunst = { value: D }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFetz;').replace('gl_PointSize = size;', 'gl_PointSize = size * 1.35; float fz = float(gl_VertexID); vFetz = vec3(fract(fz * 0.618), fract(fz * 0.377), fz * 2.4 + position.y * 0.55);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFetz; uniform sampler2D dunst;').replace('#include <map_particle_fragment>', 'vec2 fq = gl_PointCoord - 0.5; float fc = cos(vFetz.z), fs = sin(vFetz.z); fq = mat2(fc, fs, -fs, fc) * fq; float fr = dot(fq, fq) * 4.0, fa = texture2D(dunst, fq * 0.24 + vFetz.xy).r, fb = texture2D(dunst, fq * 0.60 + vFetz.yx).g; diffuseColor.a *= smoothstep(0.26, 0.80, fa * 0.72 + fb * 0.50 + 0.20 - fr * 0.55) * smoothstep(1.0, 0.45, fr) * 0.95; diffuseColor.rgb *= 0.74 + 0.62 * fb;'); }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float al; attribute float ps; varying float vAl;').replace(D ? 'gl_PointSize = size * 1.35;' : 'gl_PointSize = size;', D ? 'gl_PointSize = size * 1.35 * ps; vAl = al;' : 'gl_PointSize = size * ps; vAl = al;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAl;').replace(D ? 'diffuseColor.rgb *= 0.74' : '#include <map_particle_fragment>', D ? 'diffuseColor.a *= vAl; diffuseColor.rgb *= 0.74' : '#include <map_particle_fragment>\n diffuseColor.a *= vAl;');
  };
  m.customProgramCacheKey = () => D ? 'softfetzen' : 'softpts';
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

// Rauch einer Ebene
export function raucher(ebene, L, world) {
  if (!FARBE[ebene] || !world.group) return; const q = [];
  for (const o of [...(L.statics || []), ...(L.leben || []), ...(L.props || []), ...(L.grotte?.statics || []), ...(L.saalbauten || []).filter(o => o.n.startsWith('EH_')).map(o => ({ ...o, s: o.sx, sy: 1 }))]) {   // Hallen der Mine: nur die Maschinen und Brunnen aus stage3_neu
    const Q = QUELLEN[(o.n || '').replace(/^[A-Z][A-Z0-9]_/, '')]; if (!Q || q.some(p => p.o.x === o.x && p.o.z === o.z)) continue;
    const k = o.s || 1, c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), y = o.y ?? (L.heightAt ? L.heightAt(o.x, o.z) : 0) + (o.dy || 0);
    q.push({ o, Q, k, x: o.x + (Q[0] * c + Q[2] * s) * k, y: y + Q[1] * k * (o.sy || 1), z: o.z + (Q[2] * c - Q[0] * s) * k, d: 0 });
  }
  if (!q.length) return;
  const JE = 9, MAX = Math.min(5, q.length), p = softPoints(JE * MAX, TOENUNG[L.variant] ?? FARBE[ebene], 1), P = p.geometry.attributes.position, A = p.geometry.attributes.al, S = p.geometry.attributes.ps, nah = [];
  p.renderOrder = 2; p.visible = false; p.name = 'dunst'; world.group.add(p);
  const u0 = world.update, d0 = world.dispose;
  world.update = (dt, t, cam, fx, andere) => {
    u0.call(world, dt, t, cam, fx, andere); nah.length = 0;
    for (const e of q) { e.d = Math.hypot(e.x - cam.x, e.z - cam.z); if (e.d < e.Q[6]) nah.push(e); }
    p.visible = nah.length > 0; if (!nah.length) return; if (nah.length > MAX) nah.sort((a, b) => a.d - b.d).length = MAX;
    for (let i = 0; i < MAX; i++) { const e = nah[i]; for (let j = 0; j < JE; j++) { const n = i * JE + j; if (!e) { A.setX(n, 0); continue; }
      const [, , , hoch, gr, al, weit] = e.Q, k = (t * 0.55 / (1 + hoch) + j / JE + e.x * 0.37) % 1, w = k < 0 ? k + 1 : k, m = hoch * e.k;
      P.setXYZ(n, e.x + Math.sin(w * 5 + j * 2.1) * w * m * 0.09 + w * w * m * 0.16, e.y + w * m, e.z + Math.cos(w * 4 + j * 1.7) * w * m * 0.09);
      A.setX(n, al * Math.min(1, w * 6) * (1 - w) * Math.min(1, (weit - e.d) / (weit * 0.2))); S.setX(n, gr * e.k * (0.45 + w)); } }
    P.needsUpdate = A.needsUpdate = S.needsUpdate = true;
  };
  world.dispose = () => { p.geometry.dispose(); p.material.dispose(); p.removeFromParent(); d0?.call(world); };
}
