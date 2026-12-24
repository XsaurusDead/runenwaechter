// Anhänger für den Stabgriff aus einfachen Formen, eingefärbt in den Ecken: ein Netz, ein Material.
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
// Stab zwischen zwei Punkten (Schnur, Kiel)
function limb(list, a, b, r0, r1, color, seg = 8) {
  const d = b.clone().sub(a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return add(list, g, color, M4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1)));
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
