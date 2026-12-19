// Prozedurale Modelle der magischen Kreaturen (aus Sagen und Folklore).
// Jedes Modell schaut in Richtung +Z und steht mit den Füßen auf y = 0.
// anim(s) bekommt: t (Zeit), move (0..1), wind (Ausholen 0..1), st (Zustand), dt.
// Zustände: 0 Auftauchen, 1 Bewegen, 2 Ausholen, 3 Angriff aktiv, 4 Erholen, 5 tot, 6 schlafend
import * as THREE from 'three';
import { GLOW } from './fx.js';
import { freezeModel } from './optimize.js';

const { Group, Mesh } = THREE;
const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity }));
  s.scale.setScalar(size); return s;
}
function m(geo, mat, x = 0, y = 0, z = 0, parent) { const o = new Mesh(geo, mat); o.position.set(x, y, z); parent?.add(o); return o; }
const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
// Zylinder entlang +X von 0 bis L
const limbX = (r1, r2, L, s = 5) => new THREE.CylinderGeometry(r2, r1, L, s).translate(0, L / 2, 0).rotateZ(-Math.PI / 2);
// Zylinder nach unten (-Y) von 0 bis L
const limbDown = (r1, r2, L, s = 5) => new THREE.CylinderGeometry(r1, r2, L, s).translate(0, -L / 2, 0);

function wingGeo(span, depth, mirror, membrane = false) {
  const sh = new THREE.Shape();
  const k = mirror ? -1 : 1;
  if (membrane) {
    sh.moveTo(0, 0); sh.lineTo(k * span * 0.5, depth * 0.35); sh.lineTo(k * span, depth * 0.1);
    sh.lineTo(k * span * 0.8, -depth * 0.35); sh.lineTo(k * span * 0.55, -depth * 0.15); sh.lineTo(k * span * 0.35, -depth * 0.55);
    sh.lineTo(k * span * 0.15, -depth * 0.3); sh.lineTo(0, -depth * 0.6);
  } else {
    sh.moveTo(0, 0.05 * depth); sh.lineTo(k * span * 0.6, depth * 0.25); sh.lineTo(k * span, 0);
    sh.lineTo(k * span * 0.85, -depth * 0.3); sh.lineTo(k * span * 0.6, -depth * 0.45); sh.lineTo(k * span * 0.3, -depth * 0.6); sh.lineTo(0, -depth * 0.55);
  }
  return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
}
function makeWings(parent, span, depth, mat, x, y, z, membrane) {
  const R = new Group(), L = new Group();
  R.position.set(x, y, z); L.position.set(-x, y, z);
  m(wingGeo(span, depth, false, membrane), mat, 0, 0, 0, R);
  m(wingGeo(span, depth, true, membrane), mat, 0, 0, 0, L);
  parent.add(R, L);
  return { R, L, flap(a, fold = 0) { R.rotation.z = a; L.rotation.z = -a; R.rotation.y = -fold; L.rotation.y = fold; } };
}

// ---------------------------------------------------------------- Spinne
function spider(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000 }); mats.push(bodyM);
  const accM = lam(o.accent, { emissive: o.accentEm ?? 0x000000 });
  const legM = lam(o.leg ?? o.body, { side: THREE.DoubleSide });
  const eyeM = basic(o.eye);
  const root = new Group(); root.position.y = 0.36 * s; g.add(root);
  const thorax = m(sph(0.22 * s, 10, 8), bodyM, 0, 0, 0, root); thorax.scale.set(1, 0.72, 1.15);
  const abd = m(sph(0.36 * s, 12, 9), bodyM, 0, 0.1 * s, -0.45 * s, root); abd.scale.set(1, 0.85, 1.25);
  const mark = m(sph(0.2 * s, 8, 6), accM, 0, 0.36 * s, -0.48 * s, root); mark.scale.set(0.7, 0.25, 1.1);
  if (o.crown) for (let i = 0; i < 5; i++) { const c = m(cone(0.05 * s, 0.3 * s, 4), accM, (i - 2) * 0.08 * s, 0.25 * s, 0.05 * s, root); c.rotation.z = (i - 2) * -0.25; }
  if (o.crystals) for (let i = 0; i < 6; i++) { const c = m(new THREE.OctahedronGeometry(0.08 * s), accM, (Math.random() - 0.5) * 0.4 * s, 0.32 * s + Math.random() * 0.1 * s, -0.3 * s - Math.random() * 0.35 * s, root); c.scale.y = 2.4; c.rotation.z = (Math.random() - 0.5) * 0.8; }
  const head = m(sph(0.13 * s, 8, 6), bodyM, 0, 0.02 * s, 0.26 * s, root);
  for (let i = 0; i < 6; i++) m(sph(0.03 * s, 5, 4), eyeM, ((i % 3) - 1) * 0.06 * s, 0.07 * s + Math.floor(i / 3) * 0.045 * s, 0.37 * s, root);
  const fangs = [];
  for (const x of [-0.05, 0.05]) { const f = m(cone(0.025 * s, 0.12 * s, 4), accM, x * s, -0.07 * s, 0.36 * s, root); f.rotation.x = Math.PI; fangs.push(f); }
  const legs = [];
  const spreads = [-0.85, -0.3, 0.2, 0.7];
  for (const side of [1, -1]) for (let i = 0; i < 4; i++) {
    const leg = new Group();
    leg.position.set(side * 0.12 * s, 0, 0.1 * s - i * 0.09 * s);
    const base = (side > 0 ? 0 : Math.PI) + side * spreads[i];
    leg.rotation.y = base;
    const up = new Group(); up.rotation.z = 0.7; leg.add(up);
    m(limbX(0.035 * s, 0.03 * s, 0.4 * s), legM, 0, 0, 0, up);
    const knee = new Group(); knee.position.x = 0.4 * s; knee.rotation.z = -1.9; up.add(knee);
    m(limbX(0.03 * s, 0.012 * s, 0.66 * s), legM, 0, 0, 0, knee);
    root.add(leg);
    legs.push({ leg, up, base, side, front: i === 0, ph: i * 1.6 + (side > 0 ? 0 : Math.PI) });
  }
  return {
    g, mats, hitY: 0.4 * s,
    anim(a) {
      const w = a.move;
      for (const L of legs) {
        L.leg.rotation.y = L.base + Math.sin(a.t * 14 + L.ph) * 0.28 * w;
        L.up.rotation.z = 0.7 + Math.max(0, Math.sin(a.t * 14 + L.ph)) * 0.25 * w;
      }
      root.position.y = 0.36 * s + Math.abs(Math.sin(a.t * 14)) * 0.03 * s * w;
      // Ausholen: Vorderbeine heben
      const lift = a.st === 2 ? a.wind : a.st === 3 ? 1 : 0;
      for (const L of legs) if (L.front) L.up.rotation.z = 0.7 + lift * 1.0;
      root.rotation.x = -lift * 0.35;
      fangs.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * (0.2 + Math.sin(a.t * 20) * 0.15 * lift); });
      abd.scale.y = 0.85 + Math.sin(a.t * 3) * 0.03;
    },
  };
}

// ---------------------------------------------------------------- Vogel / Fledermaus / Harpyie
function bird(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000 }); mats.push(bodyM);
  const wingM = lam(o.wing ?? o.body, { side: THREE.DoubleSide, emissive: o.wingEm ?? 0x000000 });
  const root = new Group(); g.add(root);
  const body = m(sph(0.2 * s, 9, 7), bodyM, 0, 0, 0, root); body.scale.set(0.85, 0.8, 1.5);
  const head = new Group(); head.position.set(0, 0.1 * s, 0.3 * s); root.add(head);
  m(sph(0.12 * s, 8, 6), o.headMat ? lam(o.headMat) : bodyM, 0, 0, 0, head);
  if (o.bat) {
    for (const x of [-0.07, 0.07]) { const e = m(cone(0.04 * s, 0.14 * s, 4), bodyM, x * s, 0.12 * s, 0, head); e.rotation.z = -x * 4; }
    for (const x of [-0.03, 0.03]) { const f = m(cone(0.012 * s, 0.05 * s, 3), basic(0xffffff), x * s, -0.08 * s, 0.09 * s, head); f.rotation.x = Math.PI; }
  } else {
    const beak = m(cone(0.045 * s, 0.18 * s, 5), lam(o.beak ?? 0x222222), 0, -0.01 * s, 0.17 * s, head); beak.rotation.x = Math.PI / 2;
  }
  const eyeM = basic(o.eye);
  for (const x of [-0.06, 0.06]) m(sph(0.025 * s, 5, 4), eyeM, x * s, 0.03 * s, 0.09 * s, head);
  if (o.crest) for (let i = 0; i < 3; i++) { const c = m(cone(0.03 * s, 0.16 * s, 4), lam(o.crest), 0, 0.1 * s, -0.04 * s - i * 0.05 * s, head); c.rotation.x = -0.6 - i * 0.2; }
  const tail = m(cone(0.12 * s, 0.35 * s, 4), wingM, 0, 0, -0.38 * s, root); tail.rotation.x = -Math.PI / 2; tail.scale.z = 0.3;
  const wings = makeWings(root, 0.75 * s * (o.span ?? 1), 0.5 * s, wingM, 0.12 * s, 0.05 * s, 0.1 * s, !!o.bat);
  if (o.glowColor) { const gl = glow(o.glowColor, 1.2 * s, 0.5); root.add(gl); }
  const talons = m(new THREE.BoxGeometry(0.12 * s, 0.1 * s, 0.05 * s), lam(o.beak ?? 0x333333), 0, -0.18 * s, 0.02 * s, root);
  return {
    g, mats, hitY: 0,
    anim(a) {
      const diving = a.st === 3;
      const speed = diving ? 6 : a.st === 2 ? 22 : 12;
      const f = diving ? -0.2 + Math.sin(a.t * 6) * 0.1 : Math.sin(a.t * speed) * 0.75;
      wings.flap(f, diving ? 0.9 : 0);
      root.rotation.x = diving ? 0.5 : a.st === 2 ? -0.3 : 0;
      root.position.y = Math.sin(a.t * speed) * -0.04 * s;
      talons.position.y = diving ? -0.22 * s : -0.18 * s;
      head.rotation.y = Math.sin(a.t * 1.7) * 0.3;
    },
  };
}

// ---------------------------------------------------------------- Vierbeiner (Wolpertinger, Mantikor, Kelpie, Sternhirsch, Greif)
function quadruped(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000, transparent: !!o.opacity, opacity: o.opacity ?? 1 }); mats.push(bodyM);
  const accM = lam(o.accent ?? o.body, { emissive: o.accentEm ?? 0x000000 });
  const legLen = o.legLen * s;
  const root = new Group(); root.position.y = legLen; g.add(root);
  const body = m(sph(0.3 * s, 10, 8), bodyM, 0, 0.08 * s, 0, root); body.scale.set(o.bodyW ?? 0.85, 0.75, o.bodyL ?? 1.6);
  const neck = new Group(); neck.position.set(0, 0.18 * s, 0.38 * s * (o.bodyL ?? 1.6) / 1.6); root.add(neck);
  const head = new Group(); head.position.set(0, (o.neckH ?? 0.25) * s, 0.12 * s); neck.add(head);
  if (o.neckH > 0.2) { const n = m(new THREE.CylinderGeometry(0.09 * s, 0.13 * s, o.neckH * s, 6), bodyM, 0, o.neckH * s / 2, 0.05 * s, neck); n.rotation.x = 0.35; }
  const eyeM = basic(o.eye);
  let jaw = null;
  if (o.head === 'rabbit') {
    m(sph(0.16 * s, 8, 6), bodyM, 0, 0, 0, head);
    for (const x of [-0.06, 0.06]) { const e = m(new THREE.CylinderGeometry(0.03 * s, 0.045 * s, 0.32 * s, 5), bodyM, x * s, 0.22 * s, -0.05 * s, head); e.rotation.x = -0.35; e.rotation.z = x * 3; }
    for (const x of [-1, 1]) { // Geweih
      const a = new Group(); a.position.set(x * 0.08 * s, 0.12 * s, 0); a.rotation.z = -x * 0.5; head.add(a);
      m(new THREE.CylinderGeometry(0.012 * s, 0.02 * s, 0.25 * s, 4).translate(0, 0.12 * s, 0), accM, 0, 0, 0, a);
      const b = m(new THREE.CylinderGeometry(0.01 * s, 0.014 * s, 0.12 * s, 4).translate(0, 0.06 * s, 0), accM, 0, 0.14 * s, 0, a); b.rotation.z = x * 0.9;
    }
    for (const x of [-0.07, 0.07]) m(sph(0.03 * s, 5, 4), eyeM, x * s, 0.04 * s, 0.12 * s, head);
    for (const x of [-0.025, 0.025]) { const f = m(cone(0.015 * s, 0.06 * s, 3), basic(0xffffff), x * s, -0.08 * s, 0.13 * s, head); f.rotation.x = Math.PI; }
  } else if (o.head === 'lion') {
    const mane = m(sph(0.26 * s, 9, 7), accM, 0, 0, -0.04 * s, head); mane.scale.set(1, 1, 0.7);
    m(sph(0.16 * s, 8, 6), bodyM, 0, -0.01 * s, 0.1 * s, head);
    jaw = m(new THREE.BoxGeometry(0.16 * s, 0.05 * s, 0.14 * s), bodyM, 0, -0.1 * s, 0.17 * s, head);
    for (const x of [-0.06, 0.06]) m(sph(0.028 * s, 5, 4), eyeM, x * s, 0.04 * s, 0.24 * s, head);
  } else if (o.head === 'horse' || o.head === 'deer') {
    const skull = m(new THREE.BoxGeometry(0.16 * s, 0.17 * s, 0.38 * s), bodyM, 0, 0, 0.12 * s, head); skull.rotation.x = 0.45;
    for (const x of [-0.07, 0.07]) m(sph(0.026 * s, 5, 4), eyeM, x * s, 0.06 * s, 0.08 * s, head);
    for (const x of [-0.05, 0.05]) { const e = m(cone(0.03 * s, 0.1 * s, 4), bodyM, x * s, 0.13 * s, -0.04 * s, head); e.rotation.z = -x * 6; }
    if (o.head === 'deer') for (const x of [-1, 1]) {
      const a = new Group(); a.position.set(x * 0.05 * s, 0.12 * s, -0.02 * s); a.rotation.set(-0.3, 0, -x * 0.45); head.add(a);
      const am = o.antlerGlow ? basic(o.antlerGlow) : accM;
      m(new THREE.CylinderGeometry(0.012 * s, 0.02 * s, 0.4 * s, 4).translate(0, 0.2 * s, 0), am, 0, 0, 0, a);
      for (let k = 1; k <= 3; k++) { const b = m(new THREE.CylinderGeometry(0.008 * s, 0.012 * s, 0.16 * s, 4).translate(0, 0.08 * s, 0), am, 0, k * 0.11 * s, 0, a); b.rotation.z = x * (k % 2 ? 0.9 : -0.7); }
      if (o.antlerGlow) { const gl = glow(o.antlerGlow, 0.5 * s, 0.7); gl.position.y = 0.4 * s; a.add(gl); }
    }
    if (o.mane) for (let i = 0; i < 6; i++) { const strand = m(new THREE.BoxGeometry(0.03 * s, 0.25 * s, 0.06 * s), accM, 0, 0.1 * s - i * 0.04 * s, -0.08 * s - i * 0.05 * s, head); strand.rotation.x = 0.6; }
  } else if (o.head === 'eagle') {
    m(sph(0.15 * s, 8, 6), accM, 0, 0, 0, head);
    const beak = m(cone(0.06 * s, 0.22 * s, 5), lam(o.beak ?? 0xe0a030), 0, -0.02 * s, 0.17 * s, head); beak.rotation.x = Math.PI / 2 + 0.25;
    for (const x of [-0.07, 0.07]) m(sph(0.03 * s, 5, 4), eyeM, x * s, 0.04 * s, 0.1 * s, head);
    for (let i = 0; i < 3; i++) { const c = m(cone(0.03 * s, 0.18 * s, 4), accM, 0, 0.08 * s, -0.08 * s - i * 0.05 * s, head); c.rotation.x = -1 - i * 0.2; }
  }
  // Beine
  const legs = [];
  const lz = 0.3 * s * (o.bodyL ?? 1.6) / 1.6;
  for (const [x, z, ph] of [[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]]) {
    const L = new Group(); L.position.set(x * 0.15 * s * (o.bodyW ?? 0.85) / 0.85, 0, z * lz); root.add(L);
    m(limbDown(0.06 * s, 0.04 * s, legLen * 0.55), z > 0 && o.frontMat ? lam(o.frontMat) : bodyM, 0, 0, 0, L);
    const k = new Group(); k.position.y = -legLen * 0.52; L.add(k);
    m(limbDown(0.04 * s, 0.035 * s, legLen * 0.5), o.hoof && z < 0 || o.hoof === 'all' ? lam(o.hoofColor ?? 0x222222) : z > 0 && o.frontMat ? lam(o.frontMat) : bodyM, 0, 0, 0, k);
    legs.push({ L, k, ph });
  }
  // Schwanz
  let tail = null; const segs = [];
  if (o.tail === 'scorpion') {
    tail = new Group(); tail.position.set(0, 0.15 * s, -0.42 * s); root.add(tail);
    let parent = tail;
    for (let i = 0; i < 6; i++) {
      const seg = new Group(); seg.position.set(0, i ? 0.13 * s : 0, 0); seg.rotation.x = -0.35; parent.add(seg);
      m(sph(0.07 * s * (1 - i * 0.08), 6, 5), accM, 0, 0.06 * s, 0, seg);
      segs.push(seg); parent = seg;
    }
    const st = m(cone(0.05 * s, 0.22 * s, 5), basic(o.stinger ?? 0xff3050), 0, 0.15 * s, 0.05 * s, parent); st.rotation.x = 1.2;
    const gl = glow(o.stinger ?? 0xff3050, 0.5 * s, 0.8); gl.position.set(0, 0.18 * s, 0.1 * s); parent.add(gl);
  } else if (o.tail) {
    tail = new Group(); tail.position.set(0, 0.12 * s, -0.45 * s * (o.bodyL ?? 1.6) / 1.6); root.add(tail);
    if (o.tail === 'puff') m(sph(0.09 * s, 6, 5), lam(0xffffff), 0, 0.02 * s, -0.03 * s, tail);
    else { const t = m(new THREE.CylinderGeometry(0.02 * s, 0.05 * s, 0.45 * s, 5).translate(0, -0.22 * s, 0), o.tail === 'strands' ? accM : bodyM, 0, 0, 0, tail); t.rotation.x = 0.7; }
  }
  let wings = null;
  if (o.wings) wings = makeWings(root, o.wings * s, 0.55 * s, lam(o.wingColor ?? o.body, { side: THREE.DoubleSide }), 0.15 * s, 0.25 * s, 0.15 * s, !!o.membrane);
  if (o.spots) for (let i = 0; i < 8; i++) { const sp = m(sph(0.035 * s, 4, 3), basic(o.spots), (Math.random() - 0.5) * 0.35 * s, 0.25 * s, (Math.random() - 0.5) * 0.7 * s, root); }
  return {
    g, mats, hitY: legLen + 0.1 * s,
    anim(a) {
      const charging = a.st === 3 && o.charge;
      const hop = o.hopper;
      const freq = charging ? 18 : hop ? 9 : 10;
      const w = Math.max(a.move, charging ? 1 : 0);
      for (const l of legs) { const sw = Math.sin(a.t * freq + (hop ? 0 : l.ph)) * 0.55 * w; l.L.rotation.x = sw; l.k.rotation.x = Math.max(0, -sw) * 0.8; }
      root.position.y = legLen + (hop ? Math.abs(Math.sin(a.t * 9)) * 0.25 * s * w : Math.abs(Math.sin(a.t * freq)) * 0.03 * s * w);
      const wind = a.st === 2 ? a.wind : 0;
      neck.rotation.x = o.charge ? wind * 0.6 + (charging ? 0.5 : 0) : -wind * 0.5;
      root.rotation.x = o.charge ? 0 : -wind * 0.15;
      if (jaw) jaw.position.y = -0.1 * s - (a.st === 2 || a.st === 3 ? 0.05 * s : 0);
      if (segs.length) segs.forEach((sg, i) => { sg.rotation.x = -0.35 - (a.st === 2 ? a.wind * 0.25 : 0) + Math.sin(a.t * 3 + i) * 0.05; });
      if (tail && !segs.length) tail.rotation.y = Math.sin(a.t * 6) * 0.4;
      if (wings) { const fl = a.fly || a.st === 3 && o.flyer; wings.flap(fl ? Math.sin(a.t * 10) * 0.7 : 0.15 + Math.sin(a.t * 2) * 0.05, fl ? 0 : 1.1); }
    },
  };
}

// ---------------------------------------------------------------- Schlange (Basilisk, Lindwurm) und Hydra-Hälse
function serpent(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000 }); mats.push(bodyM);
  const bellyM = lam(o.belly ?? o.body);
  const accM = o.accentBasic ? basic(o.accent) : lam(o.accent ?? o.body, { emissive: o.accentEm ?? 0x000000 });
  const n = o.segments ?? 12;
  const segs = [];
  for (let i = 0; i < n; i++) {
    const r = 0.17 * s * (1 - (i / n) * 0.7) * (i < 2 ? 0.9 : 1);
    const seg = m(sph(r, 8, 6), i % 3 === 1 ? bellyM : bodyM, 0, r, -i * 0.2 * s, g);
    if (o.spikes && i % 2 === 0 && i < n - 2) { const sp = m(o.crystal ? new THREE.OctahedronGeometry(r * 0.5) : cone(r * 0.35, r * 1.2, 4), accM, 0, r * 0.9, 0, seg); sp.scale.y = o.crystal ? 2.5 : 1; }
    segs.push({ seg, r });
  }
  const head = new Group(); g.add(head);
  const skull = m(new THREE.BoxGeometry(0.26 * s, 0.17 * s, 0.34 * s), bodyM, 0, 0, 0.05 * s, head);
  const jaw = m(new THREE.BoxGeometry(0.22 * s, 0.06 * s, 0.3 * s), bellyM, 0, -0.1 * s, 0.06 * s, head);
  const eyeM = basic(o.eye);
  const eyes = [];
  for (const x of [-0.1, 0.1]) eyes.push(m(sph(0.035 * s, 6, 4), eyeM, x * s, 0.06 * s, 0.14 * s, head));
  const eyeGlow = glow(o.eye, 0.6 * s, 0); eyeGlow.position.set(0, 0.06 * s, 0.2 * s); head.add(eyeGlow);
  if (o.crown) for (let i = -2; i <= 2; i++) { const c = m(cone(0.03 * s, 0.22 * s, 4), accM, i * 0.05 * s, 0.14 * s, -0.04 * s, head); c.rotation.z = -i * 0.25; c.rotation.x = -0.3; }
  if (o.horns) for (const x of [-1, 1]) { const h = m(cone(0.04 * s, 0.3 * s, 5), accM, x * 0.09 * s, 0.1 * s, -0.12 * s, head); h.rotation.x = -1.1; h.rotation.z = -x * 0.3; }
  return {
    g, mats, hitY: 0.3 * s,
    anim(a) {
      const wind = a.st === 2 ? a.wind : a.st === 3 ? 1 : 0;
      const rise = (o.rise ?? 0.5) * s * wind + 0.18 * s;
      // Kopf
      head.position.set(Math.sin(a.t * 3) * 0.05 * s, rise + 0.1 * s, 0.15 * s);
      head.rotation.x = -wind * 0.3;
      jaw.rotation.x = wind * 0.5;
      eyeGlow.material.opacity = o.gaze ? wind : 0;
      // Körper schlängelt sich
      const amp = 0.18 * s * Math.max(0.25, a.move);
      for (let i = 0; i < n; i++) {
        const { seg, r } = segs[i];
        const h = i < 3 ? rise * (1 - i / 3) : 0;
        seg.position.set(Math.sin(a.t * 6 - i * 0.7) * amp * Math.min(1, i / 3), r + h, -i * 0.2 * s);
      }
    },
  };
}

function hydra(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000 }); mats.push(bodyM);
  const bellyM = lam(o.belly);
  const body = m(sph(0.7 * s, 12, 9), bodyM, 0, 0.6 * s, -0.2 * s, g); body.scale.set(1.1, 0.75, 1.3);
  for (const x of [-1, 1]) for (const z of [0.4, -0.7]) m(limbDown(0.16 * s, 0.13 * s, 0.6 * s), bodyM, x * 0.55 * s, 0.6 * s, z * s, g);
  const tail = []; for (let i = 0; i < 6; i++) tail.push(m(sph(0.25 * s * (1 - i * 0.13), 7, 5), bodyM, 0, 0.35 * s, -1.0 * s - i * 0.3 * s, g));
  const necks = [];
  const eyeM = basic(o.eye);
  for (let k = 0; k < 3; k++) {
    const segs = [];
    for (let i = 0; i < 7; i++) segs.push(m(sph(0.15 * s * (1 - i * 0.05), 7, 5), i % 2 ? bellyM : bodyM, 0, 0, 0, g));
    const head = new Group(); g.add(head);
    m(new THREE.BoxGeometry(0.28 * s, 0.18 * s, 0.38 * s), bodyM, 0, 0, 0.08 * s, head);
    const jaw = m(new THREE.BoxGeometry(0.24 * s, 0.06 * s, 0.32 * s), bellyM, 0, -0.11 * s, 0.08 * s, head);
    for (const x of [-0.1, 0.1]) m(sph(0.035 * s, 5, 4), eyeM, x * s, 0.07 * s, 0.18 * s, head);
    for (const x of [-1, 1]) { const h = m(cone(0.035 * s, 0.25 * s, 4), lam(o.accent), x * 0.08 * s, 0.1 * s, -0.08 * s, head); h.rotation.x = -1.2; }
    necks.push({ segs, head, jaw, ph: k * 2.1, x: (k - 1) * 0.45 * s });
  }
  const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  return {
    g, mats, hitY: 1.0 * s, necks,
    anim(a) {
      const wind = a.st === 2 ? a.wind : a.st === 3 ? 1 : 0;
      for (const nk of necks) {
        A.set(nk.x * 0.6, 0.9 * s, 0.5 * s);
        const sway = Math.sin(a.t * 1.6 + nk.ph);
        C.set(nk.x * 1.6 + sway * 0.25 * s, (1.9 + Math.sin(a.t * 2 + nk.ph) * 0.15 - wind * 0.3) * s, (1.0 + wind * 0.6) * s);
        B.set(nk.x * 1.2, 2.0 * s, 0.4 * s);
        nk.segs.forEach((sg, i) => { const t = i / (nk.segs.length); const u = 1 - t; P.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(B, 2 * u * t).addScaledVector(C, t * t); sg.position.copy(P); });
        nk.head.position.copy(C);
        nk.head.rotation.set(-0.2 + wind * 0.4, sway * 0.2, 0);
        nk.jaw.rotation.x = wind * 0.6 + Math.max(0, Math.sin(a.t * 3 + nk.ph)) * 0.1;
      }
      tail.forEach((t, i) => { t.position.x = Math.sin(a.t * 2 - i * 0.6) * 0.15 * s * i * 0.4; });
    },
  };
}

// ---------------------------------------------------------------- Kröte, Salamander, Irrlicht, Wasserspeier, Rochen
function toad(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000 }); mats.push(bodyM);
  const root = new Group(); g.add(root);
  const body = m(sph(0.35 * s, 10, 8), bodyM, 0, 0.3 * s, 0, root); body.scale.set(1.15, 0.75, 1);
  const belly = m(sph(0.3 * s, 8, 6), lam(o.belly), 0, 0.22 * s, 0.08 * s, root); belly.scale.set(1, 0.6, 1);
  for (let i = 0; i < 9; i++) m(sph(0.04 * s, 4, 3), lam(o.warts), (Math.random() - 0.5) * 0.5 * s, 0.45 * s, (Math.random() - 0.6) * 0.5 * s, root);
  for (const x of [-0.16, 0.16]) { m(sph(0.09 * s, 7, 5), bodyM, x * s, 0.52 * s, 0.17 * s, root); m(sph(0.06 * s, 6, 4), basic(o.eye), x * s, 0.55 * s, 0.23 * s, root); }
  const throat = m(sph(0.14 * s, 8, 6), lam(o.sac ?? o.belly), 0, 0.17 * s, 0.25 * s, root);
  for (const x of [-1, 1]) { const l = m(sph(0.12 * s, 6, 5), bodyM, x * 0.3 * s, 0.1 * s, -0.15 * s, root); l.scale.set(0.8, 0.6, 1.6); }
  return {
    g, mats, hitY: 0.35 * s,
    anim(a) {
      const hop = Math.max(0, Math.sin(a.t * 7)) * a.move;
      root.position.y = hop * 0.35 * s;
      throat.scale.setScalar(1 + (a.st === 2 ? a.wind * 0.8 : Math.max(0, Math.sin(a.t * 2)) * 0.25));
      root.rotation.x = -hop * 0.3;
    },
  };
}

function salamander(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000 }); mats.push(bodyM);
  const spotM = basic(o.spots);
  const segs = [];
  for (let i = 0; i < 9; i++) {
    const r = 0.13 * s * (i < 4 ? 1 : 1 - (i - 3) * 0.13);
    const sg = m(sph(r, 7, 5), bodyM, 0, 0.14 * s, -i * 0.17 * s, g); sg.scale.y = 0.7;
    if (i % 2 === 0) m(sph(r * 0.35, 4, 3), spotM, r * 0.4, r * 0.5, 0, sg);
    segs.push(sg);
  }
  const head = new Group(); head.position.set(0, 0.16 * s, 0.2 * s); g.add(head);
  const sk = m(new THREE.BoxGeometry(0.2 * s, 0.1 * s, 0.24 * s), bodyM, 0, 0, 0, head);
  const jaw = m(new THREE.BoxGeometry(0.18 * s, 0.04 * s, 0.2 * s), lam(o.belly), 0, -0.06 * s, 0.02 * s, head);
  for (const x of [-0.08, 0.08]) m(sph(0.03 * s, 5, 4), basic(o.eye), x * s, 0.05 * s, 0.07 * s, head);
  const mouthGlow = glow(o.spots, 0.5 * s, 0); mouthGlow.position.set(0, -0.03 * s, 0.15 * s); head.add(mouthGlow);
  const legs = [];
  for (const [x, z, ph] of [[1, 0.05, 0], [-1, 0.05, Math.PI], [1, -0.45, Math.PI], [-1, -0.45, 0]]) {
    const L = new Group(); L.position.set(x * 0.12 * s, 0.12 * s, z * s); g.add(L);
    const leg = m(limbX(0.035 * s, 0.025 * s, 0.18 * s), bodyM, 0, 0, 0, L); L.rotation.z = -0.6; if (x < 0) L.rotation.y = Math.PI;
    legs.push({ L, ph, x });
  }
  return {
    g, mats, hitY: 0.2 * s,
    anim(a) {
      segs.forEach((sg, i) => { sg.position.x = Math.sin(a.t * 9 - i * 0.6) * 0.06 * s * (0.3 + a.move) * (i / 4); });
      legs.forEach(l => { l.L.rotation.x = Math.sin(a.t * 12 + l.ph) * 0.6 * a.move; });
      const wind = a.st === 2 ? a.wind : 0;
      head.rotation.x = -wind * 0.4;
      jaw.rotation.x = wind * 0.7;
      mouthGlow.material.opacity = wind;
    },
  };
}

function wisp(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const root = new Group(); root.position.y = 0; g.add(root);
  const coreM = basic(0xffffff); const core = m(sph(0.09 * s, 8, 6), coreM, 0, 0, 0, root);
  const inner = glow(o.color, 0.7 * s, 0.9); root.add(inner);
  const outer = glow(o.color, 1.6 * s, 0.35); root.add(outer);
  const tails = [];
  for (let i = 0; i < 4; i++) { const t = glow(o.color, 0.35 * s, 0.6); root.add(t); tails.push(t); }
  const fake = lam(o.color, { emissive: 0x000000 }); mats.push(fake);
  return {
    g, mats, hitY: 0,
    anim(a) {
      const pulse = 1 + Math.sin(a.t * 9) * 0.12 + (a.st === 2 ? a.wind * 0.8 : 0);
      inner.scale.setScalar(0.7 * s * pulse); outer.scale.setScalar(1.6 * s * pulse);
      tails.forEach((t, i) => t.position.set(Math.sin(a.t * 3 + i * 1.6) * 0.22 * s, -0.1 * s - i * 0.06 * s, Math.cos(a.t * 3 + i * 1.6) * 0.22 * s));
      const vis = a.st === 0 ? 0.3 : 1;
      inner.material.opacity = 0.9 * vis; outer.material.opacity = 0.35 * vis;
      core.visible = a.st !== 0;
    },
  };
}

function gargoyle(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const stoneM = lam(o.body, { emissive: 0x000000 }); mats.push(stoneM);
  const eyeM = basic(o.eye);
  const root = new Group(); g.add(root);
  const torso = m(new THREE.BoxGeometry(0.45 * s, 0.55 * s, 0.35 * s), stoneM, 0, 0.75 * s, 0, root); torso.rotation.x = 0.35;
  const head = new Group(); head.position.set(0, 1.12 * s, 0.15 * s); root.add(head);
  m(new THREE.BoxGeometry(0.26 * s, 0.24 * s, 0.26 * s), stoneM, 0, 0, 0, head);
  const jaw = m(new THREE.BoxGeometry(0.22 * s, 0.06 * s, 0.16 * s), stoneM, 0, -0.13 * s, 0.06 * s, head);
  for (const x of [-1, 1]) { const h = m(cone(0.04 * s, 0.25 * s, 4), stoneM, x * 0.1 * s, 0.15 * s, -0.05 * s, head); h.rotation.x = -0.7; h.rotation.z = -x * 0.4; }
  const eyes = [-0.06, 0.06].map(x => m(sph(0.03 * s, 5, 4), eyeM, x * s, 0.03 * s, 0.13 * s, head));
  const arms = [-1, 1].map(x => { const A = new Group(); A.position.set(x * 0.28 * s, 0.95 * s, 0.05 * s); root.add(A); m(limbDown(0.07 * s, 0.05 * s, 0.55 * s), stoneM, 0, 0, 0, A); m(cone(0.05 * s, 0.12 * s, 3), stoneM, 0, -0.6 * s, 0.05 * s, A).rotation.x = Math.PI; return A; });
  const legs = [-1, 1].map(x => { const L = new Group(); L.position.set(x * 0.15 * s, 0.5 * s, -0.05 * s); root.add(L); m(limbDown(0.08 * s, 0.06 * s, 0.5 * s), stoneM, 0, 0, 0, L); return L; });
  const wings = makeWings(root, 0.9 * s, 0.7 * s, lam(o.wing ?? o.body, { side: THREE.DoubleSide }), 0.15 * s, 0.95 * s, -0.15 * s, true);
  const eyeGlow = glow(o.eye, 0.5 * s, 0); eyeGlow.position.set(0, 1.15 * s, 0.3 * s); root.add(eyeGlow);
  return {
    g, mats, hitY: 0.8 * s,
    anim(a) {
      const asleep = a.st === 6;
      eyes.forEach(e => e.visible = !asleep);
      eyeGlow.material.opacity = asleep ? 0 : 0.6 + Math.sin(a.t * 6) * 0.2;
      const fly = a.fly;
      wings.flap(fly ? Math.sin(a.t * 9) * 0.7 : asleep ? 0.1 : 0.3 + Math.sin(a.t * 2) * 0.1, fly ? 0 : 1.2);
      const sw = asleep ? 0 : Math.sin(a.t * 8) * 0.5 * a.move;
      legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
      const wind = a.st === 2 ? a.wind : 0;
      arms.forEach((A, i) => { A.rotation.x = asleep ? -0.3 : -wind * 2.4 + (a.st === 3 ? 0.6 : 0) + (i ? sw : -sw) * 0.5; });
      jaw.rotation.x = asleep ? 0 : wind * 0.5;
      root.rotation.x = asleep ? 0.15 : 0;
    },
  };
}

function manta(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000, side: THREE.DoubleSide }); mats.push(bodyM);
  const root = new Group(); g.add(root);
  const body = m(sph(0.35 * s, 10, 6), bodyM, 0, 0, 0, root); body.scale.set(1, 0.25, 1.2);
  const wings = makeWings(root, 1.0 * s, 0.9 * s, bodyM, 0.25 * s, 0, 0.25 * s, false);
  const tail = m(new THREE.CylinderGeometry(0.01 * s, 0.03 * s, 1.0 * s, 4).translate(0, -0.5 * s, 0), bodyM, 0, 0, -0.35 * s, root); tail.rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) m(sph(0.025 * s, 4, 3), basic(o.stars), (Math.random() - 0.5) * 1.2 * s, 0.06 * s, (Math.random() - 0.5) * 0.6 * s, root);
  for (const x of [-0.15, 0.15]) m(sph(0.035 * s, 5, 4), basic(o.eye), x * s, 0.05 * s, 0.38 * s, root);
  const gl = glow(o.stars, 2 * s, 0.25); root.add(gl);
  return {
    g, mats, hitY: 0,
    anim(a) {
      wings.flap(Math.sin(a.t * 3.5) * 0.45, 0);
      tail.rotation.y = Math.sin(a.t * 2) * 0.4;
      root.rotation.x = a.st === 3 ? 0.4 : a.st === 2 ? -0.2 : 0;
      root.rotation.z = Math.sin(a.t * 1.3) * 0.15;
    },
  };
}

// ---------------------------------------------------------------- Drache
function dragon(o) {
  const s = o.size, mats = [];
  const g = new Group();
  const bodyM = lam(o.body, { emissive: 0x000000 }); mats.push(bodyM);
  const bellyM = lam(o.belly); const hornM = lam(o.horn ?? 0x1a1410);
  const wingM = lam(o.wing, { side: THREE.DoubleSide, emissive: o.wingEm ?? 0x000000 });
  const root = new Group(); root.position.y = 0.75 * s; g.add(root);
  const body = m(sph(0.5 * s, 12, 9), bodyM, 0, 0.1 * s, 0, root); body.scale.set(0.85, 0.8, 1.6);
  const belly = m(sph(0.42 * s, 10, 6), bellyM, 0, -0.05 * s, 0.05 * s, root); belly.scale.set(0.8, 0.65, 1.5);
  for (let i = 0; i < 7; i++) { const sp = m(cone(0.06 * s, 0.2 * s, 4), hornM, 0, 0.5 * s, 0.5 * s - i * 0.18 * s, root); }
  if (o.stars) for (let i = 0; i < 16; i++) m(sph(0.02 * s, 4, 3), basic(o.stars), (Math.random() - 0.5) * 0.7 * s, 0.25 * s + Math.random() * 0.15 * s, (Math.random() - 0.5) * 1.4 * s, root);
  // Hals
  const neck = []; for (let i = 0; i < 5; i++) neck.push(m(sph(0.2 * s * (1 - i * 0.08), 8, 6), i % 2 ? bellyM : bodyM, 0, 0, 0, root));
  const head = new Group(); root.add(head);
  m(new THREE.BoxGeometry(0.34 * s, 0.26 * s, 0.42 * s), bodyM, 0, 0, 0, head);
  m(new THREE.BoxGeometry(0.26 * s, 0.16 * s, 0.34 * s), bodyM, 0, -0.03 * s, 0.33 * s, head);
  const jaw = m(new THREE.BoxGeometry(0.24 * s, 0.07 * s, 0.5 * s), bellyM, 0, -0.16 * s, 0.22 * s, head);
  for (const x of [-1, 1]) { const h = m(cone(0.05 * s, 0.42 * s, 5), hornM, x * 0.12 * s, 0.17 * s, -0.17 * s, head); h.rotation.x = -1.15; h.rotation.z = -x * 0.25; }
  const eyeM = basic(o.eye);
  for (const x of [-0.13, 0.13]) m(sph(0.04 * s, 5, 4), eyeM, x * s, 0.08 * s, 0.16 * s, head);
  const mouth = glow(o.fire, 1.2 * s, 0); mouth.position.set(0, -0.08 * s, 0.6 * s); head.add(mouth);
  // Beine
  const legs = [];
  for (const [x, z, ph] of [[1, 0.5, 0], [-1, 0.5, Math.PI], [1, -0.5, Math.PI], [-1, -0.5, 0]]) {
    const L = new Group(); L.position.set(x * 0.32 * s, -0.1 * s, z * s); root.add(L);
    m(limbDown(0.12 * s, 0.09 * s, 0.45 * s), bodyM, 0, 0, 0, L);
    const k = new Group(); k.position.y = -0.42 * s; L.add(k);
    m(limbDown(0.09 * s, 0.07 * s, 0.35 * s), bodyM, 0, 0, 0, k);
    for (let c = -1; c <= 1; c++) { const cl = m(cone(0.03 * s, 0.12 * s, 3), hornM, c * 0.05 * s, -0.36 * s, 0.07 * s, k); cl.rotation.x = Math.PI / 2; }
    legs.push({ L, k, ph });
  }
  const tail = []; for (let i = 0; i < 8; i++) tail.push(m(sph(0.18 * s * (1 - i * 0.1), 7, 5), bodyM, 0, 0, 0, root));
  const tip = m(cone(0.12 * s, 0.3 * s, 4), hornM, 0, 0, 0, root);
  const wings = makeWings(root, 2.0 * s, 1.4 * s, wingM, 0.3 * s, 0.35 * s, 0.25 * s, true);
  return {
    g, mats, hitY: 0.85 * s, head, mouthWorld: mouth,
    anim(a) {
      const fly = a.fly;
      const wind = a.st === 2 ? a.wind : a.st === 3 ? 1 : 0;
      wings.flap(fly ? Math.sin(a.t * 4.5) * 0.8 : 0.2 + Math.sin(a.t * 1.5) * 0.05, fly ? 0 : 1.0);
      for (const l of legs) { const sw = fly ? 0.9 : Math.sin(a.t * 6 + l.ph) * 0.45 * a.move; l.L.rotation.x = sw; l.k.rotation.x = fly ? -1.2 : Math.max(0, -sw); }
      // Hals: Kurve nach vorne oben, beim Feueratem zurückgezogen
      const pull = wind * 0.25 * s;
      for (let i = 0; i < neck.length; i++) {
        const t = (i + 1) / (neck.length + 1);
        neck[i].position.set(Math.sin(a.t * 1.3) * 0.05 * s * t, 0.25 * s + t * 0.55 * s, 0.7 * s + t * 0.55 * s - pull * t);
      }
      head.position.set(Math.sin(a.t * 1.3) * 0.06 * s, 0.9 * s + Math.sin(a.t * 2) * 0.04 * s, 1.35 * s - pull);
      head.rotation.x = 0.25 + (a.st === 3 ? 0.25 : -wind * 0.3);
      jaw.rotation.x = a.st === 3 ? 0.6 : wind * 0.3;
      mouth.material.opacity = a.st === 3 ? 1 : wind * 0.6;
      for (let i = 0; i < tail.length; i++) tail[i].position.set(Math.sin(a.t * 2 - i * 0.5) * 0.08 * s * i, 0.05 * s - i * 0.04 * s * (fly ? 0 : 1), -0.75 * s - i * 0.26 * s);
      tip.position.copy(tail[tail.length - 1].position).add(new THREE.Vector3(0, 0, -0.2 * s)); tip.rotation.x = -Math.PI / 2;
    },
  };
}

// ================================================================ Arten
// ai: chaser | pouncer | hopper | flyer | ranged | charger | gazer | wisp | lurker
// emerge: drop (vom Baum abseilen) | burrow (aus dem Boden) | sky (aus dem Himmel) | hide (hinter Deckung) | fade (einblenden) | statue
export const SPECIES = {
  spinne: { name: 'Waldspinne', hp: 45, speed: 2.7, radius: 0.55, dmg: 9, xp: 12, gold: [2, 4], ai: 'pouncer', emerge: 'drop', range: 1.3, windup: 0.45,
    model: () => spider({ size: 1.1, body: 0x2a2018, accent: 0xa02020, eye: 0xff3030 }) },
  brut: { name: 'Spinnenbrut', hp: 14, speed: 3.6, radius: 0.3, dmg: 4, xp: 3, gold: [0, 1], ai: 'chaser', emerge: 'burrow', range: 0.9, windup: 0.3,
    model: () => spider({ size: 0.55, body: 0x3a2a3a, accent: 0xc040ff, eye: 0xff60ff }) },
  rabe: { name: 'Schattenrabe', hp: 28, speed: 4.2, radius: 0.4, dmg: 8, xp: 12, gold: [1, 3], ai: 'flyer', emerge: 'sky', range: 1.0, windup: 0.4, fly: 4.5,
    model: () => bird({ size: 1.4, body: 0x15121c, wing: 0x221a30, eye: 0xc060ff, beak: 0x302a20, glowColor: 0x6030a0 }) },
  wolpertinger: { name: 'Wolpertinger', hp: 34, speed: 3.3, radius: 0.35, dmg: 7, xp: 10, gold: [2, 4], ai: 'hopper', emerge: 'hide', range: 1.0, windup: 0.35,
    model: () => quadruped({ size: 1.0, body: 0x9a7650, accent: 0xe8dcc0, eye: 0xffd040, legLen: 0.2, bodyL: 1.1, head: 'rabbit', tail: 'puff', wings: 0.35, wingColor: 0xb89a70, hopper: true }) },
  irrlicht: { name: 'Irrlicht', hp: 26, speed: 2.4, radius: 0.35, dmg: 9, xp: 14, gold: [2, 4], ai: 'wisp', emerge: 'fade', range: 11, windup: 0.6, fly: 1.4, proj: 'wisp',
    model: () => wisp({ size: 1.0, color: 0x60ffd0 }) },
  irrlichtBlau: { name: 'Kristall-Irrlicht', hp: 40, speed: 2.6, radius: 0.35, dmg: 12, xp: 18, gold: [2, 5], ai: 'wisp', emerge: 'fade', range: 11, windup: 0.55, fly: 1.6, proj: 'wispBlue',
    model: () => wisp({ size: 1.1, color: 0x70a0ff }) },
  kroete: { name: 'Giftkröte', hp: 55, speed: 2.0, radius: 0.5, dmg: 10, xp: 16, gold: [2, 5], ai: 'ranged', emerge: 'burrow', range: 9, windup: 0.8, proj: 'poison',
    model: () => toad({ size: 1.3, body: 0x4a6a2a, belly: 0xc8c070, warts: 0x7a9a3a, eye: 0xffa020, sac: 0xd0e060 }) },
  basilisk: { name: 'Basilisk', hp: 85, speed: 1.9, radius: 0.55, dmg: 15, xp: 24, gold: [3, 6], ai: 'gazer', emerge: 'burrow', range: 11, windup: 1.1,
    model: () => serpent({ size: 1.5, body: 0x3a5a30, belly: 0xb0a060, accent: 0xe0c040, eye: 0xffe040, crown: true, gaze: true, rise: 0.6 }) },
  kelpie: { name: 'Kelpie', hp: 95, speed: 2.3, radius: 0.6, dmg: 17, xp: 26, gold: [3, 6], ai: 'charger', emerge: 'burrow', range: 1.4, windup: 0.9,
    model: () => quadruped({ size: 1.6, body: 0x2a5a6a, accent: 0x3a8a50, eye: 0x80ffff, legLen: 0.55, head: 'horse', neckH: 0.35, mane: true, tail: 'strands', hoof: 'all', hoofColor: 0x1a2a30, opacity: 0.85, charge: true }) },
  greif: { name: 'Greif', hp: 100, speed: 4.6, radius: 0.7, dmg: 16, xp: 28, gold: [3, 7], ai: 'flyer', emerge: 'sky', range: 1.3, windup: 0.5, fly: 5,
    model: () => quadruped({ size: 1.6, body: 0xb08a50, accent: 0xf0f0e8, frontMat: 0xd8d0c0, eye: 0xffb020, legLen: 0.4, head: 'eagle', neckH: 0.15, tail: 'thin', wings: 1.4, wingColor: 0x8a6a40, flyer: true }) },
  harpyie: { name: 'Harpyie', hp: 60, speed: 3.6, radius: 0.5, dmg: 10, xp: 20, gold: [2, 5], ai: 'flyer', emerge: 'sky', range: 10, windup: 0.7, fly: 5.5, proj: 'feather', ranged: true,
    model: () => bird({ size: 2.0, body: 0x7a7a8a, wing: 0x5a5a70, headMat: 0xd8b890, eye: 0xff4040, beak: 0x8a6a30, crest: 0xc03030 }) },
  gargoyle: { name: 'Wasserspeier', hp: 115, speed: 2.4, radius: 0.55, dmg: 15, xp: 28, gold: [4, 8], ai: 'lurker', emerge: 'statue', range: 1.4, windup: 0.7,
    model: () => gargoyle({ size: 1.3, body: 0x7a7a80, eye: 0xff6020 }) },
  obsidianGargoyle: { name: 'Obsidian-Wasserspeier', hp: 140, speed: 2.6, radius: 0.55, dmg: 18, xp: 32, gold: [4, 8], ai: 'lurker', emerge: 'statue', range: 1.4, windup: 0.7,
    model: () => gargoyle({ size: 1.35, body: 0x2a2230, eye: 0xff4010, wing: 0x3a2020 }) },
  salamander: { name: 'Feuersalamander', hp: 60, speed: 2.5, radius: 0.5, dmg: 11, xp: 18, gold: [3, 5], ai: 'ranged', emerge: 'burrow', range: 9, windup: 0.7, proj: 'fire',
    model: () => salamander({ size: 1.5, body: 0x1a1a1a, belly: 0x3a2a20, spots: 0xff8a10, eye: 0xffd040 }) },
  mantikor: { name: 'Mantikor', hp: 150, speed: 2.4, radius: 0.75, dmg: 20, xp: 36, gold: [5, 9], ai: 'charger', emerge: 'hide', range: 1.6, windup: 0.8, proj: 'spike',
    model: () => quadruped({ size: 1.8, body: 0xb06a30, accent: 0x6a2a18, eye: 0xff3020, legLen: 0.42, head: 'lion', neckH: 0.1, tail: 'scorpion', stinger: 0xff2040, wings: 0.9, membrane: true, wingColor: 0x5a2a20, charge: true }) },
  fledermaus: { name: 'Glutfledermaus', hp: 24, speed: 4.6, radius: 0.35, dmg: 7, xp: 10, gold: [1, 3], ai: 'flyer', emerge: 'sky', range: 1.0, windup: 0.35, fly: 3.8,
    model: () => bird({ size: 1.2, body: 0x2a1a1a, wing: 0x5a1a10, wingEm: 0x401000, eye: 0xffa020, bat: true, span: 1.2, glowColor: 0xff5010 }) },
  kristallspinne: { name: 'Kristallspinne', hp: 70, speed: 2.8, radius: 0.6, dmg: 13, xp: 20, gold: [3, 6], ai: 'pouncer', emerge: 'drop', range: 1.4, windup: 0.45,
    model: () => spider({ size: 1.3, body: 0x2a2a4a, accent: 0x60d0ff, accentEm: 0x205070, eye: 0x80f0ff, crystals: true, leg: 0x3a3a60 }) },
  sternhirsch: { name: 'Sternenhirsch', hp: 120, speed: 2.8, radius: 0.65, dmg: 18, xp: 30, gold: [4, 8], ai: 'charger', emerge: 'hide', range: 1.5, windup: 0.8,
    model: () => quadruped({ size: 1.7, body: 0x2a3060, accent: 0x8090ff, eye: 0xffffff, legLen: 0.6, head: 'deer', neckH: 0.3, tail: 'puff', antlerGlow: 0x9ad0ff, hoof: 'all', hoofColor: 0xe0e0ff, spots: 0xffffff, charge: true }) },
  rochen: { name: 'Himmelsrochen', hp: 90, speed: 3.0, radius: 0.8, dmg: 12, xp: 26, gold: [3, 7], ai: 'flyer', emerge: 'sky', range: 10, windup: 0.8, fly: 4, proj: 'star', ranged: true,
    model: () => manta({ size: 1.6, body: 0x1a2a5a, stars: 0xc0e0ff, eye: 0xffffff }) },
};

// ================================================================ Bosse
export const BOSSES = {
  spinnenkoenigin: { name: 'Spinnenkönigin', hp: 950, speed: 2.2, radius: 1.5, dmg: 18, xp: 150, gold: [30, 45], attacks: ['webs', 'brood', 'pounce', 'webs'],
    model: () => spider({ size: 3.2, body: 0x1a1020, accent: 0xb030ff, accentEm: 0x400060, eye: 0xff40ff, crown: true }) },
  hydra: { name: 'Moorhydra', hp: 1300, speed: 1.2, radius: 1.8, dmg: 20, xp: 180, gold: [35, 50], attacks: ['volley', 'bite', 'poisonRain', 'volley'],
    model: () => hydra({ size: 2.0, body: 0x2a4a3a, belly: 0x9a9a50, accent: 0x1a1a10, eye: 0xffe040 }) },
  sturmgreif: { name: 'Sturmgreif', hp: 1250, speed: 5, radius: 1.6, dmg: 22, xp: 200, gold: [40, 55], fly: 7, attacks: ['dive', 'feathers', 'dive', 'gust'],
    model: () => quadruped({ size: 3.4, body: 0xd8d8e8, accent: 0xffffff, frontMat: 0xb0c0e0, eye: 0x60c0ff, legLen: 0.4, head: 'eagle', neckH: 0.15, tail: 'thin', wings: 1.6, wingColor: 0x6a80b0, beak: 0xffd040, flyer: true }) },
  feuerdrache: { name: 'Glutdrache', hp: 1700, speed: 2.6, radius: 2.0, dmg: 24, xp: 240, gold: [45, 60], fly: 8, attacks: ['breath', 'fireRain', 'stomp', 'breath'],
    model: () => dragon({ size: 2.6, body: 0x8a1a10, belly: 0xe0a040, wing: 0x5a1008, wingEm: 0x200400, eye: 0xffe020, fire: 0xff6010 }) },
  lindwurm: { name: 'Kristall-Lindwurm', hp: 2000, speed: 2.2, radius: 1.4, dmg: 26, xp: 280, gold: [50, 70], attacks: ['burrow', 'spikes', 'burrow', 'bite'],
    model: () => serpent({ size: 3.6, body: 0x3a3a6a, belly: 0x8080c0, accent: 0x70e0ff, accentBasic: true, eye: 0xa0ffff, spikes: true, crystal: true, horns: true, segments: 16, rise: 0.9 }) },
  sternendrache: { name: 'Sternendrache', hp: 2600, speed: 2.8, radius: 2.0, dmg: 28, xp: 320, gold: [60, 80], fly: 8, attacks: ['breath', 'meteors', 'stars', 'breath'],
    model: () => dragon({ size: 2.8, body: 0x161a40, belly: 0x5060b0, wing: 0x202860, wingEm: 0x10184a, eye: 0xffffff, fire: 0x80b0ff, stars: 0xffffff, horn: 0xd0d0ff }) },
};

export function buildModel(key) {
  const def = SPECIES[key] || BOSSES[key];
  return freezeModel(def.model());
}
export const SPECIES_KEYS = [...Object.keys(SPECIES), ...Object.keys(BOSSES)];
