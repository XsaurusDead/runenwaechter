// Magier-Figur aus einfachen Formen (Robe, Kopf, Hut), eingefärbt nach Kostüm.
// Dient als Spiegelbild im eigenen Zimmer, als Händler und später als Figur der Mitspieler.
import * as THREE from 'three';

const M4 = () => new THREE.Matrix4();
const T = (x, y, z) => M4().makeTranslation(x, y, z);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// Geometrie einfärben (Farbe pro Ecke) und in die Liste legen
function add(list, geo, color, m) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color(color);
  for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv');
  list.push(g); return g;
}
function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
const lathe = (prof, seg = 14) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// Stab zwischen zwei Punkten (Ärmel, Zopf, Geweih)
function limb(list, a, b, r0, r1, color, seg = 8) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return add(list, g, color, M4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1)));
}
const dark = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

// look: { skin, hair, hairStyle, beard, height }, costume: { hat, robe, trim, hatc, glow, ghost }
export function makeWizard(look, costume) {
  const root = new THREE.Group(), headG = new THREE.Group();
  const body = [], head = [];
  const { robe, trim, hatc } = costume, skin = look.skin, hair = look.hair;

  // ---- Robe: Saum, Rock mit Falten, Gürtel, Oberkörper, Kragen
  add(body, lathe([[0.0, 0.0], [0.365, 0.0], [0.372, 0.05], [0.352, 0.1]]), trim);
  const skirt = lathe([[0.352, 0.1], [0.325, 0.3], [0.285, 0.6], [0.24, 0.85], [0.212, 0.99]], 18);
  { const p = skirt.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.07 * Math.sin(Math.atan2(z, x) * 7) * (1 - y / 0.99); p.setXYZ(i, x * k, y, z * k); } skirt.computeVertexNormals(); }
  add(body, skirt, robe);
  add(body, lathe([[0.212, 0.99], [0.222, 1.0], [0.222, 1.06], [0.205, 1.07]]), dark(trim, 0.7));
  add(body, new THREE.BoxGeometry(0.07, 0.085, 0.03), trim, T(0, 1.03, 0.215));
  add(body, lathe([[0.205, 1.07], [0.228, 1.2], [0.232, 1.32], [0.2, 1.42], [0.11, 1.47]]), robe);
  // Schulterkragen
  add(body, lathe([[0.085, 1.515], [0.17, 1.47], [0.262, 1.36], [0.275, 1.3], [0.262, 1.295]]), hatc);
  add(body, lathe([[0.262, 1.295], [0.278, 1.3], [0.282, 1.315]]), trim);
  // Hals
  add(body, new THREE.CylinderGeometry(0.05, 0.055, 0.09, 8), skin, T(0, 1.52, 0));
  // Ärmel, Aufschläge, Hände
  for (const s of [-1, 1]) {
    const sh = V(s * 0.21, 1.4, 0), el = V(s * 0.3, 1.16, 0.04), hd = V(s * 0.25, 0.98, 0.2);
    limb(body, sh, el, 0.085, 0.08, robe); limb(body, el, hd, 0.08, 0.105, robe);
    limb(body, hd.clone().lerp(el, 0.12), hd, 0.108, 0.112, trim);
    add(body, new THREE.SphereGeometry(0.052, 8, 6), skin, T(hd.x - s * 0.005, hd.y - 0.03, hd.z + 0.03));
  }

  // ---- Kopf (eigene Gruppe, dreht sich zum Betrachter)
  const HY = 0.13; // Kopfmitte über dem Hals
  add(head, new THREE.SphereGeometry(0.108, 14, 10), skin, M4().makeScale(0.95, 1.1, 1.0).setPosition(0, HY, 0));
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(0.015, 6, 5), 0x1a1418, T(s * 0.04, HY + 0.02, 0.097)); add(head, new THREE.BoxGeometry(0.04, 0.009, 0.01), dark(hair, 0.7), M4().makeRotationZ(-s * 0.15).setPosition(s * 0.04, HY + 0.048, 0.1)); }
  add(head, new THREE.ConeGeometry(0.016, 0.04, 5), dark(skin, 0.9), M4().makeRotationX(Math.PI / 2).setPosition(0, HY - 0.005, 0.112));
  // Haare
  const cap = (r) => add(head, new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, M4().makeRotationX(-0.42).setPosition(0, HY + 0.012, -0.006));
  if (look.hairStyle === 'kurz') cap(0.116);
  else if (look.hairStyle === 'lang') { cap(0.118); add(head, new THREE.SphereGeometry(1, 10, 8), hair, M4().makeScale(0.118, 0.2, 0.07).setPosition(0, HY - 0.1, -0.072)); }
  else if (look.hairStyle === 'zopf') { cap(0.117); limb(head, V(0.06, HY + 0.02, -0.09), V(0.13, HY - 0.12, -0.04), 0.035, 0.03, hair, 6); limb(head, V(0.13, HY - 0.12, -0.04), V(0.12, HY - 0.3, 0.05), 0.03, 0.022, hair, 6); add(head, new THREE.SphereGeometry(0.03, 6, 5), costume.trim, T(0.12, HY - 0.31, 0.055)); }
  else { cap(0.124); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; add(head, new THREE.ConeGeometry(0.035, 0.1, 5), hair, M4().compose(V(Math.cos(a) * 0.085, HY + 0.07, Math.sin(a) * 0.085 - 0.02), new THREE.Quaternion().setFromUnitVectors(UP, V(Math.cos(a), 0.7, Math.sin(a)).normalize()), V(1, 1, 1))); } }
  // Bart
  if (look.beard === 'voll') add(head, new THREE.SphereGeometry(1, 10, 8), hair, M4().makeScale(0.092, 0.085, 0.07).setPosition(0, HY - 0.075, 0.045));
  else if (look.beard === 'lang') { add(head, new THREE.SphereGeometry(1, 10, 8), hair, M4().makeScale(0.09, 0.07, 0.065).setPosition(0, HY - 0.07, 0.05)); add(head, new THREE.ConeGeometry(0.075, 0.3, 8), hair, M4().makeRotationX(Math.PI).scale(V(1, 1, 0.6)).setPosition(0, HY - 0.22, 0.07)); }

  // ---- Hut
  const TOP = HY + 0.085; // Höhe der Hutkrempe
  const hood = () => add(head, new THREE.SphereGeometry(0.137, 14, 10, Math.PI / 2 + 0.72, Math.PI * 2 - 1.44), hatc, M4().makeScale(1, 1.1, 1.12).setPosition(0, HY + 0.012, -0.012));
  const circlet = (c) => add(head, new THREE.TorusGeometry(0.108, 0.012, 6, 16), c, M4().makeRotationX(Math.PI / 2).setPosition(0, HY + 0.06, 0));
  let gem = null;
  switch (costume.hat) {
    case 'spitz': {
      add(head, new THREE.CylinderGeometry(0.25, 0.262, 0.016, 18), hatc, T(0, TOP, 0));
      const cone = new THREE.CylinderGeometry(0.0, 0.128, 0.44, 12, 5, true);
      { const p = cone.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 0.22) / 0.44; p.setZ(i, p.getZ(i) - 0.17 * t * t); p.setX(i, p.getX(i) + 0.04 * t * t); } cone.computeVertexNormals(); }
      add(head, cone, hatc, T(0, TOP + 0.225, 0));
      add(head, new THREE.CylinderGeometry(0.126, 0.132, 0.05, 12, 1, true), trim, T(0, TOP + 0.034, 0));
      add(head, new THREE.BoxGeometry(0.05, 0.05, 0.015), dark(trim, 1.25), T(0, TOP + 0.034, 0.128));
      break;
    }
    case 'krempe': {
      add(head, new THREE.CylinderGeometry(0.3, 0.315, 0.014, 18), hatc, T(0, TOP, 0));
      add(head, new THREE.CylinderGeometry(0.105, 0.128, 0.11, 12), hatc, T(0, TOP + 0.06, 0));
      add(head, new THREE.SphereGeometry(0.105, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), hatc, M4().makeScale(1, 0.35, 1).setPosition(0, TOP + 0.115, 0));
      add(head, new THREE.CylinderGeometry(0.124, 0.13, 0.04, 12, 1, true), trim, T(0, TOP + 0.028, 0));
      limb(head, V(0.1, TOP + 0.03, -0.06), V(0.2, TOP + 0.24, -0.14), 0.012, 0.03, trim, 4);
      break;
    }
    case 'kapuze': hood(); add(head, new THREE.ConeGeometry(0.06, 0.16, 6), hatc, M4().makeRotationX(-2.2).setPosition(0, HY + 0.1, -0.17)); break;
    case 'maske': hood(); add(head, new THREE.SphereGeometry(0.114, 12, 6, Math.PI / 2 - 1.0, 2.0, Math.PI * 0.52, Math.PI * 0.3), dark(trim, 0.55), M4().makeScale(0.97, 1.1, 1.03).setPosition(0, HY, 0)); break;
    case 'reif': circlet(trim); gem = V(0, HY + 0.062, 0.118); break;
    case 'krone': {
      add(head, new THREE.CylinderGeometry(0.109, 0.104, 0.05, 14, 1, true), hatc, T(0, HY + 0.085, 0));
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + Math.PI / 2; add(head, new THREE.ConeGeometry(0.02, 0.07, 4), hatc, T(Math.cos(a) * 0.106, HY + 0.14, Math.sin(a) * 0.106)); }
      gem = V(0, HY + 0.088, 0.112); break;
    }
    case 'geweih': {
      circlet(hatc);
      for (const s of [-1, 1]) { const b = 0xd8c8a0, a0 = V(s * 0.07, HY + 0.08, -0.01), a1 = V(s * 0.17, HY + 0.25, -0.03), a2 = V(s * 0.2, HY + 0.4, 0.0); limb(head, a0, a1, 0.02, 0.016, b, 5); limb(head, a1, a2, 0.016, 0.006, b, 5); limb(head, a1, V(s * 0.27, HY + 0.3, 0.03), 0.014, 0.005, b, 5); limb(head, a0.clone().lerp(a1, 0.5), V(s * 0.1, HY + 0.27, 0.06), 0.013, 0.005, b, 5); }
      break;
    }
  }

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (costume.ghost) { mat.transparent = true; mat.opacity = 0.62; }
  const bodyMesh = new THREE.Mesh(merge(body), mat), headMesh = new THREE.Mesh(merge(head), mat);
  headG.position.y = 1.5; headG.add(headMesh); root.add(bodyMesh, headG);
  const extra = [];
  if (costume.glow != null) {
    const gm = new THREE.MeshBasicMaterial({ color: costume.glow, fog: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.372, 0.011, 5, 24).rotateX(Math.PI / 2), gm); ring.position.y = 0.055; root.add(ring); extra.push(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.281, 0.007, 5, 20).rotateX(Math.PI / 2), gm); ring2.position.y = 1.31; root.add(ring2); extra.push(ring2);
  }
  if (gem) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.022), new THREE.MeshBasicMaterial({ color: costume.glow ?? costume.trim, fog: false })); g.position.copy(gem); headG.add(g); extra.push(g); }
  root.scale.setScalar(look.height || 1);

  const tmp = V();
  return {
    root, head: headG,
    // target: Punkt in der Welt, zu dem die Figur schaut (oder null)
    update(dt, t, target) {
      bodyMesh.rotation.z = Math.sin(t * 1.1) * 0.012; bodyMesh.scale.y = 1 + Math.sin(t * 1.7) * 0.005;
      let yaw = Math.sin(t * 0.4) * 0.15, pitch = 0;
      if (target) { root.worldToLocal(tmp.copy(target)); yaw = THREE.MathUtils.clamp(Math.atan2(tmp.x, tmp.z), -1.0, 1.0); pitch = THREE.MathUtils.clamp(-Math.atan2(tmp.y - 1.63, Math.hypot(tmp.x, tmp.z)), -0.4, 0.4); }
      headG.rotation.y += (yaw - headG.rotation.y) * Math.min(1, dt * 4); headG.rotation.x += (pitch - headG.rotation.x) * Math.min(1, dt * 4);
    },
    dispose() { bodyMesh.geometry.dispose(); headMesh.geometry.dispose(); mat.dispose(); for (const e of extra) { e.geometry.dispose(); e.material.dispose(); } root.removeFromParent(); },
  };
}

// Kleiner Anhänger für den Stabgriff
export function makeCharm(def) {
  const list = [], c = def.color;
  const cord = () => limb(list, V(0, 0, 0), V(0, -0.035, 0), 0.0012, 0.0012, 0x3a2a1c, 4);
  cord();
  const at = T(0, -0.05, 0);
  switch (def.shape) {
    case 'zahn': add(list, new THREE.ConeGeometry(0.008, 0.032, 6), c, M4().makeRotationX(Math.PI).setPosition(0, -0.05, 0)); break;
    case 'kugel': add(list, new THREE.SphereGeometry(0.011, 8, 6), c, at); break;
    case 'scheibe': add(list, new THREE.CylinderGeometry(0.013, 0.013, 0.003, 12), c, M4().makeRotationX(Math.PI / 2).setPosition(0, -0.05, 0)); break;
    case 'sanduhr': add(list, new THREE.ConeGeometry(0.009, 0.016, 8), c, T(0, -0.042, 0)); add(list, new THREE.ConeGeometry(0.009, 0.016, 8), c, M4().makeRotationX(Math.PI).setPosition(0, -0.058, 0)); break;
    case 'zylinder': add(list, new THREE.CylinderGeometry(0.008, 0.007, 0.02, 8), c, at); break;
    case 'ring': add(list, new THREE.TorusGeometry(0.011, 0.003, 5, 12), c, at); break;
    case 'feder': add(list, new THREE.SphereGeometry(1, 6, 4), c, M4().makeScale(0.007, 0.026, 0.0015).setPosition(0, -0.058, 0)); break;
    case 'schluessel': add(list, new THREE.TorusGeometry(0.007, 0.002, 4, 10), c, T(0, -0.043, 0)); add(list, new THREE.BoxGeometry(0.003, 0.024, 0.003), c, T(0, -0.061, 0)); add(list, new THREE.BoxGeometry(0.009, 0.003, 0.003), c, T(0.004, -0.07, 0)); break;
    case 'laterne': add(list, new THREE.BoxGeometry(0.014, 0.02, 0.014), c, at); add(list, new THREE.ConeGeometry(0.012, 0.008, 4), c, T(0, -0.036, 0)); break;
    default: add(list, new THREE.OctahedronGeometry(0.012), c, M4().makeScale(0.8, 1.4, 0.8).setPosition(0, -0.052, 0));
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merge(list), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: def.glow ?? 0x000000, emissiveIntensity: def.glow != null ? 0.6 : 0 })));
  return g;
}
