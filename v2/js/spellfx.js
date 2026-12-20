// Aussehen der Zauber: jedes Geschoss hat eine eigene Form, einen eigenen Schweif und einen eigenen Einschlag,
// und jeder Flächen-, Ketten-, Wellen- und Himmelszauber seinen eigenen Effekt. Reine Darstellung – die Wirkung
// rechnet weiterhin der Spielleiter (sim.js). Drei Partikel-Größen stehen bereit: fx (normal), fx.big (weiche
// Schwaden für Feuer, Nebel, Staub) und fx.fine (feine Funken, Schnee, Tropfen).
import * as THREE from 'three';
import { GLOW } from './fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const rnd = (a = 1) => (Math.random() - 0.5) * a;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, fog: false, ...o });
const lit = (color, o = {}) => basic(color, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o });
const glow = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity, fog: false })); s.scale.setScalar(size); return s; };
const mesh = (geo, mat, f) => { const m = new THREE.Mesh(geo, mat); f?.(m); return m; };
// Geometrie nur einmal anlegen
const G = {}; const geo = (k, make) => G[k] || (G[k] = make());
const oct = () => geo('oct', () => new THREE.OctahedronGeometry(1, 0));
const ico = () => geo('ico', () => new THREE.IcosahedronGeometry(1, 0));
const ico1 = () => geo('ico1', () => new THREE.IcosahedronGeometry(1, 1));
const coneZ = () => geo('coneZ', () => new THREE.ConeGeometry(1, 1, 6).rotateX(Math.PI / 2));     // Spitze nach +z (Flugrichtung)
const ringXZ = () => geo('ring', () => new THREE.RingGeometry(0.86, 1, 44).rotateX(-Math.PI / 2));
const arc = () => geo('arc', () => new THREE.TorusGeometry(1, 0.07, 4, 16, Math.PI).rotateX(Math.PI / 2));
// flache Mondsichel (Außenkreis minus versetzter Innenkreis), von beiden Seiten sichtbar
const crescent = () => geo('crescent', () => { const sh = new THREE.Shape(), n = 22; for (let i = 0; i <= n; i++) { const a = 0.992 + (6.283 - 1.984) * i / n; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a), Math.sin(a)); } for (let i = 0; i <= n; i++) { const a = (6.283 - 1.397) - (6.283 - 2.794) * i / n; sh.lineTo(0.4 + Math.cos(a) * 0.85, Math.sin(a) * 0.85); } return new THREE.ShapeGeometry(sh); });
const beamY = () => geo('beam', () => new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0));
// Partikel mit gleichmäßiger Rate, unabhängig von der Bildrate
const rate = (v, key, perSec, dt) => { const a = (v[key] || 0) + perSec * dt, n = Math.floor(a); v[key] = a - n; return n; };
const back = (v, k = 1) => { const l = Math.hypot(v.vx, v.vy, v.vz) || 1; return V(-v.vx / l * k, -v.vy / l * k, -v.vz / l * k); };
// Ring am Boden, der sich ausdehnt und verblasst
function groundRing(beams, x, y, z, r, color, life = 0.5, from = 0.2) { const m = mesh(ringXZ(), lit(color, { opacity: 0.9, side: THREE.DoubleSide })); m.position.set(x, y, z); beams.mesh(m, life, (o, k) => { o.scale.setScalar(from + (r - from) * (1 - (1 - k) * (1 - k))); o.material.opacity = 0.9 * (1 - k); }); }
function puff(beams, pos, color, size, life = 0.3) { const s = glow(color, 0.1); s.position.copy(pos); beams.mesh(s, life, (o, k) => { o.scale.setScalar(size * (0.3 + 0.7 * k)); o.material.opacity = 1 - k; }); }
// Strahlenkranz: n Partikelstöße in festen Richtungen (Stern, Kreuz)
function rays(fx, pos, n, color, speed, life, tilt = 0) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + tilt, d = V(Math.cos(a), Math.sin(a) * 0.6 + 0.2, Math.sin(a)); fx.emit(pos, 5, color, { speed, dir: d.normalize(), spread: 0.08, life, drag: 2.5 }); } }

// ================================================================ Geschosse
// make(): Modell · orient: zeigt in Flugrichtung · tick(v, dt, fx, beams, t): Bewegung und Schweif · hit(pos, v, fx, beams, H): Einschlag
export const PROJ_STYLE = {
  // Glutpfeil: glühende Pfeilspitze, Funkenschweif, kleine Stichflamme
  glut: { orient: true,
    make: () => { const g = new THREE.Group(); g.add(mesh(coneZ(), basic(0xfff0b0), m => m.scale.set(0.05, 0.05, 0.42)), mesh(coneZ(), lit(0xff6a18, { opacity: 0.7 }), m => { m.scale.set(0.09, 0.09, 0.6); m.position.z = -0.12; }), glow(0xff7a20, 0.55)); return g; },
    tick: (v, dt, fx) => { fx.emit(v.mesh.position, rate(v, 'a', 70, dt), Math.random() < 0.5 ? 0xff7a20 : 0xffc850, { speed: 0.5, life: 0.28, spread: 0.6, dir: back(v, 1.5) }); fx.big.emit(v.mesh.position, rate(v, 'b', 14, dt), 0xd04810, { speed: 0.2, life: 0.22 }); },
    hit: (p, v, fx) => { fx.emit(p, 18, 0xffa030, { speed: 3, life: 0.5, gravity: 7, dir: UP, spread: 0.7 }); fx.big.emit(p, 4, 0xff5a10, { speed: 0.8, life: 0.35, gravity: -2 }); } },
  // Eissplitter: wirbelnder Kristall, rieselnder Schnee, Splitterregen
  eis: { orient: true,
    make: () => { const g = new THREE.Group(), c = mesh(oct(), basic(0xe6f8ff), m => m.scale.set(0.055, 0.055, 0.22)); c.name = 'spin'; g.add(c, mesh(oct(), lit(0x7ad8ff, { opacity: 0.5 }), m => m.scale.set(0.09, 0.03, 0.3)), glow(0xa8ecff, 0.38)); return g; },
    tick: (v, dt, fx) => { const c = v.mesh.children[0]; c.rotation.z += dt * 14; v.mesh.children[1].rotation.z -= dt * 9; fx.fine.emit(v.mesh.position, rate(v, 'a', 45, dt), Math.random() < 0.6 ? 0xffffff : 0x9fdcff, { speed: 0.3, life: 0.5, gravity: 1.6, spread: 0.8 }); },
    hit: (p, v, fx) => { fx.fine.emit(p, 26, 0xdff6ff, { speed: 4, life: 0.55, gravity: 9 }); fx.emit(p, 6, 0x8fe4ff, { speed: 1.2, life: 0.4 }); } },
  // Dornenwurf: kreiselnder Dorn, Blätter im Fahrtwind
  dorn: { orient: true,
    make: () => { const g = new THREE.Group(); g.add(mesh(coneZ(), basic(0x5a8a3a), m => m.scale.set(0.035, 0.035, 0.46)), mesh(coneZ(), basic(0xb8e070), m => { m.scale.set(0.02, 0.07, 0.16); m.position.z = -0.1; }), mesh(coneZ(), basic(0xb8e070), m => { m.scale.set(0.07, 0.02, 0.16); m.position.z = -0.16; }), glow(0x7ae06a, 0.3, 0.7)); return g; },
    tick: (v, dt, fx) => { v.mesh.children[1].rotation.z += dt * 18; v.mesh.children[2].rotation.z += dt * 18; fx.emit(v.mesh.position, rate(v, 'a', 26, dt), pick([0x7ae06a, 0xc8e060, 0x4a9a3a]), { speed: 0.9, life: 0.6, gravity: 2.2, spread: 1 }); },
    hit: (p, v, fx) => { fx.emit(p, 16, 0x7ae06a, { speed: 2.6, life: 0.6, gravity: 5 }); fx.emit(p, 7, 0xe0d060, { speed: 1.6, life: 0.7, gravity: 3 }); } },
  // Sternschnuppe: wirbelnder Stern mit langem, schnurgeradem Kometenschweif; zerplatzt als fünfzackiger Stern
  stern: { orient: true,
    make: () => { const g = new THREE.Group(); for (const a of [0, Math.PI / 2]) g.add(mesh(oct(), basic(0xffffff), m => { m.scale.set(0.2, 0.045, 0.045); m.rotation.z = a; })); g.add(mesh(oct(), lit(0xd09aff), m => m.scale.set(0.11, 0.11, 0.05)), glow(0xd09aff, 0.6)); return g; },
    tick: (v, dt, fx) => { for (let i = 0; i < 2; i++) v.mesh.children[i].rotation.z += dt * 11; fx.fine.emit(v.mesh.position, rate(v, 'a', 110, dt), 0xffffff, { speed: 0.05, life: 0.55, spread: 0.3 }); fx.emit(v.mesh.position, rate(v, 'b', 22, dt), 0xc88aff, { speed: 0.3, life: 0.4 }); },
    hit: (p, v, fx, beams) => { rays(fx, p, 5, 0xffffff, 4.5, 0.35, Math.random() * 6); rays(fx.fine, p, 5, 0xd09aff, 3, 0.5, 0.63); puff(beams, p, 0xe8ccff, 1.3, 0.22); } },
  // Hammerwurf: schwerer, sich überschlagender Schmiedehammer, der glüht und Funken schlägt
  hammer: { orient: true,
    make: () => { const g = new THREE.Group(), h = new THREE.Group(); h.add(mesh(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), basic(0x5a5a64), m => { m.scale.set(0.15, 0.15, 0.26); m.position.y = 0.2; }), mesh(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), basic(0xff8a30), m => { m.scale.set(0.16, 0.05, 0.27); m.position.y = 0.2; }), mesh(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), basic(0x7a5230), m => m.scale.set(0.04, 0.4, 0.04))); g.add(h, glow(0xff7a20, 0.75, 0.8)); return g; },
    tick: (v, dt, fx) => { v.mesh.children[0].rotation.x += dt * 15; fx.emit(v.mesh.position, rate(v, 'a', 40, dt), pick([0xffc040, 0xff7a20, 0xffffff]), { speed: 1.4, life: 0.4, gravity: 6, spread: 1 }); },
    hit: (p, v, fx, beams, H) => { groundRing(beams, p.x, H(p.x, p.z) + 0.1, p.z, 1.6, 0xffb060, 0.35); fx.emit(p, 26, 0xffd070, { speed: 5, life: 0.5, gravity: 9 }); } },
  // Wasserstrahl: gestreckter Tropfen, der Tröpfchen verliert; klatscht als Fontäne auf
  wasser: { orient: true,
    make: () => { const g = new THREE.Group(); g.add(mesh(ico1(), basic(0x4aa8ff, { transparent: true, opacity: 0.9 }), m => m.scale.set(0.085, 0.085, 0.3)), mesh(ico1(), lit(0xbfe8ff, { opacity: 0.6 }), m => { m.scale.set(0.05, 0.05, 0.16); m.position.z = 0.12; }), glow(0x5ab8ff, 0.45, 0.8)); return g; },
    tick: (v, dt, fx, beams, t) => { v.mesh.children[0].scale.x = v.mesh.children[0].scale.y = 0.085 + Math.sin(t * 30) * 0.012; fx.fine.emit(v.mesh.position, rate(v, 'a', 80, dt), Math.random() < 0.5 ? 0x7ac8ff : 0xdff2ff, { speed: 0.6, life: 0.45, gravity: 7, spread: 0.8 }); fx.big.emit(v.mesh.position, rate(v, 'b', 7, dt), 0x2a5a8a, { speed: 0.1, life: 0.3 }); },
    hit: (p, v, fx, beams, H) => { fx.fine.emit(p, 34, 0x9ad8ff, { speed: 3.4, life: 0.7, gravity: 10, dir: UP, spread: 0.6 }); groundRing(beams, p.x, Math.max(H(p.x, p.z) + 0.08, p.y - 0.6), p.z, 0.9, 0x7ac8ff, 0.4); } },
  // Mondsichel: sich drehende Sichel aus Mondlicht, lila Staub; schneidet als aufblitzender Bogen
  mond: { orient: true,
    make: () => { const g = new THREE.Group(), s = new THREE.Group(); s.add(mesh(arc(), lit(0xc79aff, { opacity: 0.95 }), m => m.scale.set(0.8, 1, 1.7)), mesh(arc(), basic(0xf4e8ff), m => m.scale.set(0.7, 0.5, 1.35))); s.position.z = -0.35; g.add(s, glow(0xa060e0, 0.9, 0.55)); return g; },
    tick: (v, dt, fx, beams, t) => { v.mesh.children[0].rotation.z = Math.sin(t * 5) * 0.5; const p = v.mesh.position; fx.emit(V(p.x + rnd(1.4), p.y + rnd(0.2), p.z + rnd(1.4)), rate(v, 'a', 34, dt), 0xa060e0, { speed: 0.2, life: 0.7, gravity: -0.4 }); fx.fine.emit(p, rate(v, 'b', 40, dt), 0xe8d0ff, { speed: 0.4, life: 0.5, jitter: 1.2 }); },
    hit: (p, v, fx, beams) => { const m = mesh(arc(), lit(0xe0c0ff, { opacity: 1 })); m.position.copy(p); m.rotation.y = Math.atan2(v.vx, v.vz); beams.mesh(m, 0.28, (o, k) => { o.scale.set(0.6 + k * 1.6, 1, 0.8 + k * 2.4); o.material.opacity = 1 - k; }); fx.emit(p, 14, 0xb080f0, { speed: 2.2, life: 0.5 }); } },
  // Feuerball: brodelnde Kugel mit rotierender Flammenhülle, dicker Feuer- und Rauchschweif
  feuerball: { orient: false,
    make: () => { const g = new THREE.Group(); g.add(mesh(ico1(), basic(0xfff2a0), m => m.scale.setScalar(0.15)), mesh(ico(), lit(0xff6a18, { opacity: 0.75 }), m => m.scale.setScalar(0.24)), mesh(ico(), lit(0xd02a08, { opacity: 0.5, wireframe: true }), m => m.scale.setScalar(0.31)), glow(0xff7a20, 1.15)); return g; },
    tick: (v, dt, fx, beams, t) => { v.mesh.children[1].rotation.set(t * 5, t * 3, 0); v.mesh.children[2].rotation.set(-t * 4, t * 6, t * 2); v.mesh.children[1].scale.setScalar(0.24 + Math.sin(t * 22) * 0.025); fx.big.emit(v.mesh.position, rate(v, 'a', 34, dt), pick([0xff5a10, 0xff9020, 0xa02808]), { speed: 0.5, life: 0.5, gravity: -1.4, spread: 1 }); fx.emit(v.mesh.position, rate(v, 'b', 40, dt), pick([0xffc040, 0xff7a20]), { speed: 1.2, life: 0.4, gravity: 2 }); },
    hit: () => {} },
  // Eislanze: lange Lanze, um die sich eine Frostspirale windet
  lanze: { orient: true,
    make: () => { const g = new THREE.Group(); g.add(mesh(coneZ(), basic(0xe8fbff), m => m.scale.set(0.05, 0.05, 1.0)), mesh(coneZ(), lit(0x7ad8ff, { opacity: 0.55 }), m => { m.scale.set(0.09, 0.09, 0.7); m.position.z = -0.2; }), glow(0x8fe4ff, 0.6)); return g; },
    tick: (v, dt, fx, beams, t) => { const n = rate(v, 'a', 70, dt), p = v.mesh.position, f = V(v.vx, v.vy, v.vz).normalize(), s = V().crossVectors(f, UP).normalize(), u = V().crossVectors(s, f); for (let i = 0; i < n; i++) { const a = t * 26 + i * 0.4, q = p.clone().addScaledVector(s, Math.cos(a) * 0.14).addScaledVector(u, Math.sin(a) * 0.14); fx.fine.emit(q, 1, i % 3 ? 0xbff0ff : 0xffffff, { speed: 0.05, life: 0.5 }); } },
    hit: (p, v, fx) => { const d = V(v.vx, v.vy, v.vz).normalize(); fx.fine.emit(p, 26, 0xdff6ff, { speed: 5, life: 0.4, dir: d, spread: 0.5, gravity: 4 }); fx.emit(p, 8, 0x8fe4ff, { speed: 1.4, life: 0.5 }); } },
  // Schattenpfeil: schwarzer Kern, der Licht schluckt, mit wabernden Schlieren; fällt beim Treffer in sich zusammen
  schatten: { orient: true,
    make: () => { const g = new THREE.Group(); g.add(mesh(ico1(), basic(0x0c0614), m => m.scale.set(0.09, 0.09, 0.2)), mesh(geo('torus', () => new THREE.TorusGeometry(1, 0.12, 4, 14)), lit(0xa060e0, { opacity: 0.8 }), m => m.scale.setScalar(0.13)), glow(0x7a30c0, 0.7, 0.9)); return g; },
    tick: (v, dt, fx, beams, t) => { v.mesh.children[1].rotation.z = t * 9; v.mesh.children[1].scale.setScalar(0.13 + Math.sin(t * 16) * 0.03); fx.emit(v.mesh.position, rate(v, 'a', 50, dt), pick([0xa060e0, 0x5a20a0]), { speed: 0.25, life: 0.65, jitter: 0.3, gravity: -0.3 }); fx.big.emit(v.mesh.position, rate(v, 'b', 10, dt), 0x3a1466, { speed: 0.15, life: 0.45 }); },
    hit: (p, v, fx, beams) => { for (let i = 0; i < 22; i++) { const d = V(rnd(2), rnd(2), rnd(2)).normalize(); fx.emit(p.clone().addScaledVector(d, 0.9), 1, 0xa060e0, { speed: 3.2, dir: d.multiplyScalar(-1), spread: 0.05, life: 0.3, drag: 0.2 }); } puff(beams, p, 0x6a28b0, 0.9, 0.3); } },
  // Arkane Salve: kleine Runenkristalle mit kreisendem Ring; zerplatzen in einem Lichtring
  arkan: { orient: false,
    make: () => { const g = new THREE.Group(); g.add(mesh(oct(), basic(0xffe6ff), m => m.scale.set(0.06, 0.1, 0.06)), mesh(geo('torus', () => new THREE.TorusGeometry(1, 0.12, 4, 14)), lit(0xff8ae0, { opacity: 0.9 }), m => m.scale.setScalar(0.12)), glow(0xd09aff, 0.42)); return g; },
    tick: (v, dt, fx, beams, t) => { v.mesh.children[0].rotation.y = t * 8; v.mesh.children[1].rotation.set(t * 6, t * 9, 0); fx.emit(v.mesh.position, rate(v, 'a', 30, dt), pick([0xff9ae8, 0xd09aff]), { speed: 0.3, life: 0.4 }); },
    hit: (p, v, fx, beams) => { const m = mesh(geo('torus', () => new THREE.TorusGeometry(1, 0.12, 4, 14)), lit(0xff9ae8)); m.position.copy(p); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); beams.mesh(m, 0.3, (o, k) => { o.scale.setScalar(0.1 + k * 0.55); o.material.opacity = 1 - k; }); fx.fine.emit(p, 14, 0xffd0ff, { speed: 2, life: 0.4 }); } },
  // Glutregen: taumelnde Glutbrocken, die Funken und Rauch ziehen
  funke: { orient: false,
    make: () => { const g = new THREE.Group(); g.add(mesh(geo('dode', () => new THREE.DodecahedronGeometry(1, 0)), basic(0xff8a28), m => m.scale.setScalar(0.085)), mesh(geo('dode', () => new THREE.DodecahedronGeometry(1, 0)), basic(0x5a1a08), m => { m.scale.setScalar(0.06); m.position.set(0.04, 0.03, 0); }), glow(0xffa040, 0.5)); return g; },
    tick: (v, dt, fx) => { v.mesh.rotation.x += dt * 9; v.mesh.rotation.z += dt * 6; fx.emit(v.mesh.position, rate(v, 'a', 34, dt), pick([0xffa040, 0xffe080]), { speed: 0.8, life: 0.45, gravity: 4 }); fx.big.emit(v.mesh.position, rate(v, 'b', 8, dt), 0x6a2408, { speed: 0.2, life: 0.5, gravity: -1 }); },
    hit: () => {} },
  // Phönixfunke: kleiner Feuervogel mit schlagenden Flügeln und Federschweif; steigt beim Treffer als Flamme auf
  phoenix: { orient: true,
    make: () => { const g = new THREE.Group(), wing = geo('wing', () => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.16, 0.42, 0.04, -0.22], 3)); b.computeVertexNormals(); return b; }), wm = lit(0xffb030, { side: THREE.DoubleSide, opacity: 0.95 });
      g.add(mesh(wing, wm), mesh(wing, wm, m => { m.scale.x = -1; }), mesh(coneZ(), basic(0xfff0a0), m => m.scale.set(0.05, 0.05, 0.34)), mesh(coneZ(), lit(0xff5a10), m => { m.scale.set(0.03, 0.09, 0.3); m.position.z = -0.3; m.rotation.x = Math.PI; }), glow(0xffa030, 0.95)); return g; },
    tick: (v, dt, fx, beams, t) => { const f = Math.sin(t * 20) * 0.8; v.mesh.children[0].rotation.z = f; v.mesh.children[1].rotation.z = -f; fx.emit(v.mesh.position, rate(v, 'a', 55, dt), pick([0xffa030, 0xffd860, 0xff5a10]), { speed: 0.6, life: 0.6, jitter: 0.35, gravity: -0.6 }); fx.big.emit(v.mesh.position, rate(v, 'b', 12, dt), 0xe05a10, { speed: 0.2, life: 0.35 }); },
    hit: (p, v, fx, beams) => { fx.emit(p, 30, 0xffb040, { speed: 2.4, life: 0.9, dir: UP, spread: 0.5, gravity: -2.5 }); fx.big.emit(p, 8, 0xff7a20, { speed: 1, life: 0.6, gravity: -3 }); puff(beams, p, 0xffd070, 1.6, 0.3); } },
  // Gletscherspeer: mächtiger Kristallspeer mit Zacken, der Frostnebel hinter sich herzieht und beim Einschlag zerbirst
  speer: { orient: true,
    make: () => { const g = new THREE.Group(); g.add(mesh(coneZ(), basic(0xf2fdff), m => m.scale.set(0.09, 0.09, 1.5))); for (let i = 0; i < 3; i++) g.add(mesh(oct(), basic(0x9fe0ff), m => { const a = i / 3 * 6.283; m.scale.set(0.05, 0.14, 0.22); m.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.5); m.rotation.z = a - Math.PI / 2; })); g.add(mesh(coneZ(), lit(0x6ac8ff, { opacity: 0.45 }), m => { m.scale.set(0.17, 0.17, 1.2); m.position.z = -0.3; }), glow(0xbff0ff, 1.0)); return g; },
    tick: (v, dt, fx) => { fx.big.emit(v.mesh.position, rate(v, 'a', 20, dt), pick([0x8ad0f0, 0xcfeaff]), { speed: 0.3, life: 0.6, spread: 1 }); fx.fine.emit(v.mesh.position, rate(v, 'b', 60, dt), 0xffffff, { speed: 0.5, life: 0.6, gravity: 1.5, jitter: 0.2 }); },
    hit: (p, v, fx, beams, H) => { fx.fine.emit(p, 60, 0xe8fbff, { speed: 6, life: 0.7, gravity: 10 }); fx.big.emit(p, 10, 0x9ad8f8, { speed: 1.5, life: 0.6 }); groundRing(beams, p.x, H(p.x, p.z) + 0.1, p.z, 2.2, 0xbff0ff, 0.5); } },
  // Kugelblitz: pulsierende Kugel in zwei kreisenden Ringen, aus der ständig kleine Blitze zucken
  kugel: { orient: false,
    make: () => { const g = new THREE.Group(), tor = geo('torus', () => new THREE.TorusGeometry(1, 0.12, 4, 14)); g.add(mesh(ico1(), basic(0xf0f8ff), m => m.scale.setScalar(0.2)), mesh(tor, lit(0x7ab8ff), m => m.scale.setScalar(0.36)), mesh(tor, lit(0xbfe0ff), m => m.scale.setScalar(0.44)), glow(0x9ad0ff, 1.8)); return g; },
    tick: (v, dt, fx, beams, t) => { v.mesh.children[0].scale.setScalar(0.2 + Math.sin(t * 24) * 0.035); v.mesh.children[1].rotation.set(t * 5, t * 3, 0); v.mesh.children[2].rotation.set(t * 2, 0, t * 6); for (let i = rate(v, 'a', 11, dt); i > 0; i--) { const d = V(rnd(2), rnd(2), rnd(2)).normalize().multiplyScalar(0.55 + Math.random() * 0.5); beams.bolt(v.mesh.position, v.mesh.position.clone().add(d), 0x9ad0ff, 0.012, 0.12, 4, 0.22); } fx.fine.emit(v.mesh.position, rate(v, 'b', 30, dt), 0xcfe6ff, { speed: 1.6, life: 0.3 }); },
    hit: (p, v, fx, beams) => { for (let i = 0; i < 7; i++) beams.bolt(p, p.clone().add(V(rnd(2), rnd(2), rnd(2)).normalize().multiplyScalar(1.4)), 0x9ad0ff, 0.02, 0.2, 5, 0.4); fx.emit(p, 20, 0xbfe0ff, { speed: 4, life: 0.35 }); } },
  // Windklinge: breite, fast durchsichtige Schneide mit pfeilschnellen Windstreifen
  klinge: { orient: true,
    make: () => { const g = new THREE.Group(), s = new THREE.Group(); s.add(mesh(arc(), lit(0xe8f6ff, { opacity: 0.8 }), m => m.scale.set(0.9, 1, 2.1)), mesh(arc(), lit(0x9ad0ff, { opacity: 0.4 }), m => { m.scale.set(1.0, 2, 1.5); m.position.z = -0.25; })); s.position.z = -0.5; g.add(s, glow(0xcfe8ff, 0.8, 0.5)); return g; },
    tick: (v, dt, fx) => { const p = v.mesh.position, b = back(v, 5); fx.fine.emit(V(p.x + rnd(1.6), p.y + rnd(0.3), p.z + rnd(1.6)), rate(v, 'a', 70, dt), 0xffffff, { speed: 0.2, dir: b, life: 0.18, drag: 0 }); fx.big.emit(p, rate(v, 'b', 8, dt), 0x8aa8c0, { speed: 0.4, life: 0.3 }); },
    hit: (p, v, fx) => { fx.big.emit(p, 10, 0xcfe0ee, { speed: 2.5, life: 0.4 }); fx.fine.emit(p, 16, 0xffffff, { speed: 4, life: 0.25 }); } },
  // Schwarmruf: drei summende Käfer, die umeinander kreisen
  kaefer: { orient: false,
    make: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.add(mesh(ico1(), basic(0x1e3a14), m => m.scale.set(0.035, 0.03, 0.055)), mesh(ico1(), lit(0xc8ff5a, { opacity: 0.8 }), m => { m.scale.set(0.06, 0.008, 0.035); m.position.y = 0.03; })); g.add(b); } g.add(glow(0xc8ff5a, 0.35, 0.7)); return g; },
    tick: (v, dt, fx, beams, t) => { for (let i = 0; i < 3; i++) { const b = v.mesh.children[i], a = t * (9 + i * 2) + i * 2.1; b.position.set(Math.cos(a) * 0.13, Math.sin(a * 1.3) * 0.09, Math.sin(a) * 0.13); b.children[1].scale.x = 0.06 + Math.sin(t * 90 + i) * 0.03; } fx.fine.emit(v.mesh.position, rate(v, 'a', 26, dt), pick([0xc8ff5a, 0x7ae06a]), { speed: 0.4, life: 0.4, jitter: 0.3 }); },
    hit: (p, v, fx) => { fx.emit(p, 14, 0x9aff3a, { speed: 2.2, life: 0.6, gravity: 6 }); fx.fine.emit(p, 10, 0x3a6a1a, { speed: 3, life: 0.5, gravity: 4 }); } },
};

// ================================================================ Explosionen je Element (Feuerball, Meteor, Glutregen, Hammer …)
export function boomFx(ev, { fx, beams, H }) {
  const p = V(ev.x, ev.y, ev.z), r = ev.r, gy = H(ev.x, ev.z) + 0.1;
  switch (ev.el) {
    case 'eis': fx.fine.emit(p, Math.round(50 * r), 0xe8fbff, { speed: 4 * r, life: 0.7, gravity: 9 }); fx.big.emit(p, Math.round(8 * r), 0x9ad8f8, { speed: r, life: 0.7 }); groundRing(beams, ev.x, gy, ev.z, r, 0xbff0ff, 0.5); return true;
    case 'sturm': for (let i = 0; i < Math.round(3 * r); i++) beams.bolt(p, p.clone().add(V(rnd(2), Math.random(), rnd(2)).normalize().multiplyScalar(r)), 0x9ad0ff, 0.025, 0.25, 6, 0.5); fx.emit(p, Math.round(26 * r), 0xbfe0ff, { speed: 4 * r, life: 0.35 }); groundRing(beams, ev.x, gy, ev.z, r, 0x7ab8ff, 0.3); return true;
    case 'schatten': for (let i = 0; i < Math.round(22 * r); i++) { const d = V(rnd(2), rnd(1), rnd(2)).normalize(); fx.emit(p.clone().addScaledVector(d, r), 1, 0xa060e0, { speed: 3 * r, dir: d.multiplyScalar(-1), spread: 0.05, life: 0.4, drag: 0.3 }); } fx.big.emit(p, Math.round(8 * r), 0x4a1c80, { speed: r * 0.6, life: 0.9, gravity: -1 }); groundRing(beams, ev.x, gy, ev.z, r, 0x8a40d0, 0.6, r); return true;
    case 'natur': fx.emit(p, Math.round(30 * r), 0x7ae06a, { speed: 3 * r, life: 0.8, gravity: 5 }); fx.emit(p, Math.round(12 * r), 0xe0d060, { speed: 2 * r, life: 0.9, gravity: 3 }); fx.big.emit(p, Math.round(6 * r), 0x3f8a34, { speed: r, life: 0.8 }); return true;
    case 'arkan': rays(fx, p, 8, 0xffffff, 3.5 * r, 0.4); fx.fine.emit(p, Math.round(40 * r), 0xd09aff, { speed: 3 * r, life: 0.6 }); groundRing(beams, ev.x, gy, ev.z, r, 0xd09aff, 0.45); puff(beams, p, 0xf0d8ff, r * 1.6, 0.25); return true;
    default: fx.big.emit(p, Math.round(16 * r), 0xff6a18, { speed: 2.2 * r, life: 0.6, gravity: -1.5 }); fx.big.emit(p, Math.round(8 * r), 0x3a2418, { speed: r, life: 1.3, gravity: -1.2, drag: 1 }); groundRing(beams, ev.x, gy, ev.z, r, 0xffb060, 0.35); return false;   // dazu die bisherige Explosion
  }
}

// ================================================================ Zauber ohne Geschoss: je Zauber (ev.s) ein eigener Effekt
// Rückgabe true = fertig, false = zusätzlich den Standardeffekt zeigen
export function spellFx(ev, T) {
  const f = SPELL_FX[ev.s]; return f ? f(ev, T) !== false : false;
}
const P3 = (a) => V(a[0], a[1], a[2]);
// Kegel füllen: n Partikelwolken entlang der Richtung
function coneFill(fx, o, d, range, cols, { n = 6, count = 20, speed = 1.25, spread = 0.4, life = 0.7, gravity = 0, drag = 2.2 } = {}) { for (let i = 0; i < n; i++) fx.emit(o.clone().addScaledVector(d, 0.3 + i * 0.3), count, cols[i % cols.length], { speed: range * speed, dir: d, spread, life, drag, gravity }); }
function skyStar(T, x, z, delay, k) {
  const { fx, beams, H } = T, y = H(x, z), to = V(x, y + 0.3, z), from = to.clone().add(V(4 + rnd(3), 17, rnd(4))), g = new THREE.Group();
  for (const a of [0, Math.PI / 2]) g.add(mesh(oct(), basic(0xffffff), m => { m.scale.set(0.34 * k, 0.07 * k, 0.07 * k); m.rotation.z = a; })); g.add(glow(0xd09aff, 1.4 * k));
  beams.mesh(g, delay, (o, q) => { o.position.lerpVectors(from, to, q * q); o.rotation.z += 0.3; fx.fine.emit(o.position, 3, 0xffffff, { speed: 0.1, life: 0.5 }); if (Math.random() < 0.5) fx.emit(o.position, 1, 0xc88aff, { speed: 0.4, life: 0.4 }); });
}
const SPELL_FX = {
  // ---- Kegel
  flammenwoge: (ev, { fx }) => { const o = P3(ev.o), d = P3(ev.d); coneFill(fx.big, o, d, ev.range, [0xff6a18, 0xffa030, 0xc02808], { count: 9, life: 0.6, gravity: -1.5 }); coneFill(fx, o, d, ev.range, [0xffd070, 0xff7a20], { count: 14 }); fx.fine.emit(o.clone().addScaledVector(d, ev.range * 0.6), 30, 0xffe090, { speed: 2, life: 0.9, gravity: -1.5, jitter: ev.range * 0.5 }); },
  windstoss: (ev, { fx }) => { const o = P3(ev.o), d = P3(ev.d); coneFill(fx.fine, o, d, ev.range, [0xffffff, 0xdfeeff], { count: 26, speed: 2.2, spread: 0.25, life: 0.3, drag: 0.5 }); coneFill(fx.big, o, d, ev.range, [0xb8b098, 0x9ab0c0], { n: 4, count: 6, speed: 1, life: 0.6 }); fx.emit(o.clone().addScaledVector(d, 1.5), 12, 0x7ae06a, { speed: ev.range, dir: d, spread: 0.5, life: 0.8, gravity: 2 }); },
  schattenklinge: (ev, { fx, beams }) => { const o = P3(ev.o), d = P3(ev.d), m = mesh(arc(), lit(0xc79aff, { opacity: 1, side: THREE.DoubleSide })); m.position.copy(o).addScaledVector(d, 0.6); m.rotation.y = Math.atan2(d.x, d.z); m.rotation.z = 0.7;
    beams.mesh(m, 0.34, (q, k) => { q.scale.set(0.5 + k * ev.range * 0.55, 3.2, 0.5 + k * ev.range * 0.9); q.rotation.z = 0.7 - k * 1.4; q.material.opacity = 1 - k * k; }); coneFill(fx, o, d, ev.range, [0xa060e0, 0x3a1466], { count: 12, speed: 1.4, spread: 0.3, life: 0.45 }); fx.fine.emit(o.clone().addScaledVector(d, ev.range * 0.5), 24, 0xe8d0ff, { speed: 3, life: 0.4, jitter: 1 }); },
  sturmfront: (ev, { fx, beams }) => { const o = P3(ev.o), d = P3(ev.d); coneFill(fx.big, o, d, ev.range, [0x6a8ab0, 0x9ab8d8, 0x4a5a78], { count: 9, speed: 1.3, life: 0.6 }); coneFill(fx.fine, o, d, ev.range, [0xffffff, 0x9ad0ff], { count: 16, speed: 2, spread: 0.3, life: 0.35 });
    for (let i = 0; i < 4; i++) { const a = o.clone().addScaledVector(d, 1 + Math.random() * ev.range * 0.5).add(V(rnd(1.5), rnd(1), rnd(1.5))); beams.bolt(a, a.clone().addScaledVector(d, 1.5 + Math.random() * 2).add(V(rnd(1.5), rnd(1), rnd(1.5))), 0x9ad0ff, 0.018, 0.22, 5, 0.5); } },
  drachenatem: (ev, { fx }) => { const o = P3(ev.o), d = P3(ev.d); for (let i = 0; i < 3; i++) fx.big.emit(o.clone().addScaledVector(d, 0.3 + i * 0.5), 5, pick([0xfff0a0, 0xffa030, 0xff5a10]), { speed: ev.range * 1.3, dir: d, spread: 0.22 + i * 0.06, life: 0.55, drag: 2.2, gravity: -1 }); fx.emit(o.clone().addScaledVector(d, 0.4), 12, 0xffd860, { speed: ev.range * 1.5, dir: d, spread: 0.2, life: 0.5, drag: 2 }); return true; },
  // ---- Ketten (ev.pts)
  funkenschlag: (ev, { fx, beams, flash }) => { for (let i = 0; i < ev.pts.length - 1; i++) { const a = P3(ev.pts[i]), b = P3(ev.pts[i + 1]); beams.bolt(a, b, 0xffe870, 0.018, 0.34, 12, 0.55); beams.bolt(a, b, 0xffffff, 0.009, 0.24, 7, 0.3); beams.bolt(a, b, 0xffc040, 0.008, 0.3, 16, 0.8); fx.fine.emit(b, 26, 0xfff0a0, { speed: 4, life: 0.4, gravity: 6 }); } flash(P3(ev.pts[0]), 0xfff0a0, 0.1); return true; },
  sonnenstrahl: (ev, { fx, beams, flash }) => { for (let i = 0; i < ev.pts.length - 1; i++) { const a = P3(ev.pts[i]), b = P3(ev.pts[i + 1]), dir = b.clone().sub(a), len = dir.length();
      for (const [w, col, op] of [[0.22, 0xffa020, 0.5], [0.08, 0xfff6d0, 1]]) { const m = mesh(beamY(), lit(col, { opacity: op })); m.position.copy(a); m.scale.set(w, len, w); m.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); beams.mesh(m, 0.42, (o, k) => { o.scale.x = o.scale.z = w * (1 + Math.sin(k * 9) * 0.5) * (1 - k); o.material.opacity = op * (1 - k); }); }
      puff(beams, b, 0xffd870, 1.6, 0.4); fx.emit(b, 18, 0xffc040, { speed: 1.6, life: 0.9, gravity: -2 }); for (let q = 0; q < 8; q++) fx.fine.emit(a.clone().addScaledVector(dir, Math.random()), 2, 0xfff0b0, { speed: 0.4, life: 0.7, gravity: -1 }); } flash(P3(ev.pts[0]), 0xffd870, 0.25); return true; },
  kettenblitz: (ev, { fx, beams, flash }) => { for (let i = 0; i < ev.pts.length - 1; i++) { const a = P3(ev.pts[i]), b = P3(ev.pts[i + 1]); beams.bolt(a, b, 0x5a9aff, 0.05, 0.32, 9, 0.45); beams.bolt(a, b, 0xbfe0ff, 0.02, 0.24, 14, 0.7);
      const mid = a.clone().lerp(b, 0.3 + Math.random() * 0.4); for (let q = 0; q < 2; q++) beams.bolt(mid, mid.clone().add(V(rnd(2.4), rnd(1.6), rnd(2.4))), 0x7ab8ff, 0.015, 0.2, 4, 0.4); fx.emit(b, 26, 0x9ad0ff, { speed: 3.5, life: 0.4 }); fx.big.emit(b, 3, 0x4a7ad0, { speed: 0.5, life: 0.3 }); } flash(P3(ev.pts[0]), 0x9ad8ff, 0.18); return true; },
  // ---- Wellen um den Zaubernden
  flutring: (ev, { fx, beams, H }) => { const y = H(ev.x, ev.z) + 0.15; groundRing(beams, ev.x, y, ev.z, ev.r, 0x5ab8ff, 0.55); setTimeout(() => groundRing(beams, ev.x, y, ev.z, ev.r * 0.8, 0xbfe8ff, 0.5), 110);
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, d = V(Math.cos(a), 0, Math.sin(a)); fx.fine.emit(V(ev.x, y + 0.3, ev.z).addScaledVector(d, 0.5), 5, i % 2 ? 0x7ac8ff : 0xdff2ff, { speed: ev.r * 1.5, dir: d.clone().setY(0.55), spread: 0.15, life: 0.7, gravity: 9, drag: 1 }); } fx.big.emit(V(ev.x, y + 0.4, ev.z), 10, 0x3a78b0, { speed: ev.r * 0.6, life: 0.5 }); return true; },
  lichtblitz: (ev, { fx, beams, H, flash }) => { const c = V(ev.x, H(ev.x, ev.z) + 1.2, ev.z); puff(beams, c, 0xfff6d0, ev.r * 2.6, 0.3); flash(c, 0xfff0c0, 0.45);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, d = V(Math.cos(a), rnd(0.5), Math.sin(a)).normalize(), m = mesh(beamY(), lit(0xffe090)); m.position.copy(c); m.quaternion.setFromUnitVectors(UP, d); beams.mesh(m, 0.32, (o, k) => { o.scale.set(0.04 * (1 - k), ev.r * (0.3 + k), 0.04 * (1 - k)); o.material.opacity = 1 - k; }); } fx.fine.emit(c, 50, 0xffffff, { speed: ev.r * 2, life: 0.4 }); return true; },
  frostnova: (ev, { fx, beams, H }) => { const y = H(ev.x, ev.z); groundRing(beams, ev.x, y + 0.12, ev.z, ev.r, 0xbff0ff, 0.5);
    const n = 16, spikes = new THREE.Group(), m = basic(0xdff6ff, { transparent: true, opacity: 0.92 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(0.2), rr = ev.r * (0.55 + (i % 3) * 0.2), s = mesh(geo('coneY', () => new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0)), m); s.position.set(ev.x + Math.cos(a) * rr, H(ev.x + Math.cos(a) * rr, ev.z + Math.sin(a) * rr), ev.z + Math.sin(a) * rr); s.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); s.userData.h = 0.7 + Math.random() * 0.9; s.userData.w = 0.12 + Math.random() * 0.1; spikes.add(s); }
    beams.mesh(spikes, 1.3, (o, k) => { const up = Math.min(1, k * 9), down = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; for (const s of o.children) s.scale.set(s.userData.w * down, Math.max(0.01, s.userData.h * up * down), s.userData.w * down); });
    fx.fine.emit(V(ev.x, y + 0.6, ev.z), 70, 0xffffff, { speed: ev.r * 1.6, life: 0.8, gravity: 2, drag: 2.5 }); fx.big.emit(V(ev.x, y + 0.4, ev.z), 14, 0x8ad0f0, { speed: ev.r * 0.8, life: 0.7 }); return true; },
  // ---- Schläge vom Himmel
  sternenregen: (ev, T) => { const y = T.H(ev.x, ev.z) + 0.1, m = mesh(ringXZ(), lit(0xd09aff, { side: THREE.DoubleSide })); m.position.set(ev.x, y, ev.z); T.beams.mesh(m, ev.d, (o, k) => { o.scale.setScalar(ev.r * (1.15 - 0.15 * k)); o.rotation.y = k * 3; o.material.opacity = 0.35 + 0.5 * k; });
    skyStar(T, ev.x, ev.z, ev.d, 1.2); for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, rr = Math.random() * ev.r * 0.8; skyStar(T, ev.x + Math.cos(a) * rr, ev.z + Math.sin(a) * rr, ev.d * (0.75 + Math.random() * 0.35), 0.6); } return true; },
  seelenernte: (ev, { fx, beams, H }) => { const y = H(ev.x, ev.z); setTimeout(() => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, p = V(ev.x + Math.cos(a) * ev.r * 0.7, y + 0.3, ev.z + Math.sin(a) * ev.r * 0.7); fx.big.emit(p, 2, 0xc8a8ff, { speed: 0.3, life: 1.3, gravity: -2.4, drag: 0.4 }); fx.fine.emit(p, 5, 0xe8d8ff, { speed: 0.5, life: 1.1, gravity: -2.8 }); } }, ev.d * 1000);
    const blade = mesh(arc(), lit(0x8a40d0, { side: THREE.DoubleSide })); blade.position.set(ev.x, y + 1.0, ev.z); beams.mesh(blade, ev.d + 0.25, (o, k) => { o.scale.set(ev.r, 1, ev.r); o.rotation.y = k * 7; o.material.opacity = 0.7 * Math.min(1, k * 4) * (1 - Math.max(0, k - 0.8) * 5); }); return false; },
  donnerschlag: (ev, { fx, beams, H }) => { const y = H(ev.x, ev.z); setTimeout(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + rnd(0.5), p = V(ev.x, y + 0.2, ev.z); beams.bolt(p, V(ev.x + Math.cos(a) * ev.r, y + 0.15, ev.z + Math.sin(a) * ev.r), 0x9ad0ff, 0.02, 0.3, 6, 0.35); } fx.fine.emit(V(ev.x, y + 0.3, ev.z), 40, 0xdfeeff, { speed: 6, life: 0.4, gravity: 6 }); }, Math.max(0, ev.d) * 1000); return false; },
  meteor: (ev, { fx, H }) => { const y = H(ev.x, ev.z); setTimeout(() => { fx.big.emit(V(ev.x, y + 0.6, ev.z), 26, 0x3a2a22, { speed: 3, life: 1.8, gravity: -1.6, drag: 1 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; fx.emit(V(ev.x, y + 0.3, ev.z), 4, 0xffa030, { speed: 7, dir: V(Math.cos(a), 0.9, Math.sin(a)).normalize(), spread: 0.15, life: 0.9, gravity: 9, drag: 0.5 }); } }, ev.d * 1000); return false; },
  // ---- Heilung, Schutz, Flüche
  heilendebluete: (ev, { fx, H }) => { const y = H(ev.x, ev.z) + 0.2; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283 * 3, rr = ev.r * (i / 36); setTimeout(() => fx.emit(V(ev.x + Math.cos(a) * rr, y, ev.z + Math.sin(a) * rr), 3, pick([0xff9ad0, 0xffffff, 0xffd0e8]), { speed: 0.5, life: 1.3, gravity: -1.8, drag: 0.6 }), i * 12); } fx.fine.emit(V(ev.x, y + 0.8, ev.z), 30, 0xfff0a0, { speed: ev.r * 0.8, life: 1.0, gravity: -0.6 }); return false; },
  frostschild: (ev, { fx, pos }) => { const p = pos(ev.pid); if (p) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; fx.fine.emit(V(p.x + Math.cos(a) * 0.8, p.y - 0.3 + rnd(1.2), p.z + Math.sin(a) * 0.8), 5, 0xdff6ff, { speed: 0.6, life: 0.7, gravity: 1 }); } return false; },
  nachtschleier: (ev, { fx, pos }) => { const p = pos(ev.pid); if (p) { for (let i = 0; i < 26; i++) { const d = V(rnd(2), rnd(1.4), rnd(2)).normalize(); fx.big.emit(p.clone().addScaledVector(d, 1.6), 1, 0x2a1050, { speed: 2.6, dir: d.multiplyScalar(-1), spread: 0.05, life: 0.6, drag: 0.4 }); } fx.emit(p, 16, 0x7a40c0, { speed: 0.8, life: 0.8, jitter: 1 }); } return false; },
  steinhaut: (ev, { fx, beams, pos, H }) => { const p = pos(ev.pid); if (p) { groundRing(beams, p.x, H(p.x, p.z) + 0.1, p.z, 1.6, 0xb8a888, 0.45); fx.emit(V(p.x, H(p.x, p.z) + 0.2, p.z), 30, 0x9a8a70, { speed: 2.5, life: 0.7, gravity: 6, dir: UP, spread: 0.8 }); fx.big.emit(V(p.x, H(p.x, p.z) + 0.3, p.z), 8, 0x6a5a48, { speed: 1.2, life: 0.8 }); } return false; },
  mondfluch: (ev, { fx, beams }) => { const p = V(ev.x, ev.y, ev.z), m = mesh(crescent(), lit(0xe8d8ff, { side: THREE.DoubleSide })); m.position.copy(p).setY(p.y + 0.9); beams.mesh(m, 1.3, (o, k) => { o.scale.setScalar(0.3 + Math.sin(k * 3.14) * 0.1); o.rotation.y = k * 5; o.rotation.z = 0.35; o.material.opacity = Math.sin(k * 3.14); o.position.y += 0.004; }); puff(beams, p.clone().setY(p.y + 0.9), 0xb080f0, 1.4, 0.5);
    for (let i = 0; i < 16; i++) fx.fine.emit(V(p.x + rnd(1.2), p.y + rnd(0.8), p.z + rnd(1.2)), 2, 0xd8c8ff, { speed: 0.3, life: 1.2, gravity: -0.5 }); fx.emit(p, 14, 0xa060e0, { speed: 1.2, life: 0.6 }); return true; },
  fluch: (ev, { fx, beams }) => { const p = V(ev.x, ev.y, ev.z); for (let i = 0; i < 3; i++) { const m = mesh(geo('torus', () => new THREE.TorusGeometry(1, 0.12, 4, 14)), lit(i % 2 ? 0x8a20c0 : 0xc02060)); m.position.copy(p).setY(p.y - 0.2 + i * 0.3); m.rotation.x = Math.PI / 2; beams.mesh(m, 0.7, (o, k) => { o.scale.setScalar(0.9 - k * 0.55); o.rotation.z = k * (i % 2 ? 5 : -5); o.material.opacity = 1 - k * k; }); }
    fx.emit(p, 22, 0x6a1890, { speed: 1.4, life: 0.9, gravity: 2.5 }); fx.big.emit(p, 6, 0x400a30, { speed: 0.4, life: 0.8, gravity: 0.6 }); return true; },
};
