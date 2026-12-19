// Offene Stages: Layout (für Simulation und Darstellung) und Optik je Biom.
import * as THREE from 'three';
import { makeRng } from './rng.js';
import { GLOW } from './fx.js';
import { ITEMS } from './items.js';
import { mergeStatic } from './optimize.js';

export const WORLD_R = 46;

export const BIOMES = [
  { key: 'wald', name: 'Verwunschener Wald', species: ['spinne', 'wolpertinger', 'rabe', 'irrlicht'], boss: 'spinnenkoenigin',
    sky: [0x040814, 0x163234], fog: [0x0e2024, 0.024], ground: [0x24472a, 0x2e4220, 0x3a3020], hemi: [0x8098c8, 0x2a3a2a, 2.3], sun: [0xa8c0ff, 1.4], moon: 0xcfe6ff,
    fill: [['tree', 150], ['bigtree', 12], ['rock', 25], ['mushroom', 0]], cover: ['bigtree', 'rock', 'wall'], edge: 'tree', pillar: 'bigtree', ambient: 'wald' },
  { key: 'moor', name: 'Nebelmoor', species: ['kroete', 'irrlicht', 'basilisk', 'kelpie'], boss: 'hydra',
    sky: [0x0a120e, 0x3a4a3a], fog: [0x2a3a30, 0.038], ground: [0x3a3a22, 0x2a3020, 0x4a4228], hemi: [0x9ab09a, 0x2a2a1a, 1.5], sun: [0xc0d0a0, 1.0],
    fill: [['deadtree', 70], ['pool', 22], ['rock', 18], ['reeds', 0]], cover: ['deadtree', 'rock', 'wall'], edge: 'deadtree', pillar: 'deadtree', ambient: 'moor' },
  { key: 'berg', name: 'Windspitzen', species: ['greif', 'harpyie', 'gargoyle', 'rabe'], boss: 'sturmgreif',
    sky: [0x3a6aa8, 0xd8e0e8], fog: [0xa0b0c0, 0.018], ground: [0x6a6a6a, 0x7a7468, 0xc8ccd0], hemi: [0xffffff, 0x606870, 1.8], sun: [0xfff0d0, 2.0], sunSprite: 0xfff4d0,
    fill: [['spire', 26], ['rock', 40], ['column', 16]], cover: ['spire', 'wall', 'rock'], edge: 'spire', pillar: 'column', ambient: 'berg' },
  { key: 'vulkan', name: 'Glutschlund', species: ['salamander', 'mantikor', 'fledermaus', 'obsidianGargoyle'], boss: 'feuerdrache',
    sky: [0x1a0505, 0x8a2a10], fog: [0x3a120a, 0.028], ground: [0x1a1416, 0x2a1a18, 0x3a2a20], hemi: [0xff9a6a, 0x200808, 1.4], sun: [0xff7a40, 1.4],
    fill: [['obsidian', 34], ['lavapool', 12], ['rock', 30]], cover: ['obsidian', 'rock', 'wall'], edge: 'obsidian', pillar: 'obsidian', ambient: 'vulkan' },
  { key: 'kristall', name: 'Kristallgrotten', species: ['kristallspinne', 'irrlichtBlau', 'basilisk', 'fledermaus'], boss: 'lindwurm',
    sky: [0x05030c, 0x120a20], fog: [0x0c0818, 0.034], ground: [0x2a2440, 0x1e1a30, 0x34305a], hemi: [0x9080ff, 0x100818, 1.5], sun: [0x8070ff, 0.6], cave: true,
    fill: [['crystal', 38], ['stalagmite', 40], ['rock', 18]], cover: ['crystal', 'stalagmite', 'wall'], edge: 'stalagmite', pillar: 'crystal', ambient: 'kristall' },
  { key: 'himmel', name: 'Sternengarten', species: ['sternhirsch', 'rochen', 'greif', 'harpyie'], boss: 'sternendrache',
    sky: [0x05051a, 0x4a3a90], fog: [0x20204a, 0.014], ground: [0x3a6a4a, 0x4a7a5a, 0x9aa0c0], hemi: [0xc0c8ff, 0x304050, 1.7], sun: [0xffe8ff, 1.3], stars: true, island: true,
    fill: [['startree', 50], ['column', 20], ['rock', 16]], cover: ['column', 'startree', 'wall'], edge: 'none', pillar: 'column', ambient: 'himmel' },
];

const COLLIDE_R = { tree: 0.45, bigtree: 1.1, rock: 1, deadtree: 0.4, spire: 1.8, column: 0.6, obsidian: 1.2, lavapool: 2.6, crystal: 1.2, stalagmite: 0.7, startree: 0.5 };

// ================================================================ Layout
export function generateLayout(stage, depth, seed, playerCount = 1) {
  const biome = BIOMES[stage % BIOMES.length];
  const r = makeRng(seed);
  const L = { stage, depth, seed, biome, R: WORLD_R, obstacles: [], colliders: [], zones: [], statues: [], altars: [], bossAltars: [], chests: [], shop: null, pc: playerCount };
  L.start = { x: r.range(-6, 6), z: 38 };
  L.lair = { x: r.range(-12, 12), z: -34 };
  const pois = [{ ...L.start, c: 16 }, { ...L.lair, c: 16 }];
  const place = (min, maxR = 40, minStart = 14) => {
    for (let k = 0; k < 400; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * maxR;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x - L.start.x, z - L.start.z) < minStart) continue;
      if (pois.every(p => Math.hypot(p.x - x, p.z - z) >= Math.max(min, p.c))) { const p = { x, z, c: min }; pois.push(p); return p; }
    }
    return null;
  };
  const itemPool = r.shuffle(ITEMS.map(i => i.id));
  let itemIdx = 0;
  const nextItem = () => itemPool[itemIdx++ % itemPool.length];
  let oid = 1;

  // Schatzkammer: Ruinen im Halbkreis, darin Altäre (jeder Spieler darf eines nehmen)
  const tre = place(14, 34, 16);
  if (tre) {
    L.treasure = tre;
    const face = Math.atan2(L.start.x - tre.x, L.start.z - tre.z);
    for (let k = 0; k < 3; k++) {
      const a = face + Math.PI + (k - 1) * 1.1;
      L.obstacles.push({ kind: 'wall', x: tre.x + Math.sin(a) * 4.2, z: tre.z + Math.cos(a) * 4.2, len: 4.2, rot: a, h: 2.4 + r() * 1.2 });
    }
    const n = playerCount + 1;
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * 1.6;
      L.altars.push({ id: 'a' + oid++, x: tre.x + Math.cos(face) * off, z: tre.z - Math.sin(face) * off, item: nextItem() });
    }
  }
  // Händler
  const sh = place(14, 36, 12);
  if (sh) {
    const face = Math.atan2(L.start.x - sh.x, L.start.z - sh.z);
    const fx = Math.sin(face), fz = Math.cos(face), rx = Math.cos(face), rz = -Math.sin(face);
    L.shop = { x: sh.x, z: sh.z, rot: face, slots: [] };
    const priceBase = 28 + stage * 8 + depth * 20;
    [['item', nextItem(), priceBase + r.int(0, 12)], ['item', nextItem(), priceBase + r.int(4, 18)], ['hp', null, 10 + stage * 2]].forEach(([kind, item, price], k) => {
      L.shop.slots.push({ id: 's' + oid++, kind, item, price, x: sh.x + fx * 1.2 + rx * (k - 1) * 1.3, z: sh.z + fz * 1.2 + rz * (k - 1) * 1.3 });
    });
    L.colliders.push({ x: sh.x - fx * 0.6, z: sh.z - fz * 0.6, r: 1.1 });
  }
  // Truhen
  for (let k = 0; k < 3; k++) { const c = place(9, 42, 8); if (c) L.chests.push({ id: 'c' + oid++, x: c.x, z: c.z, rot: r() * 6.28 }); }
  // Hinterhalt-Zonen
  const zoneCount = Math.min(9, 6 + Math.floor(stage / 2) + depth);
  for (let k = 0; k < zoneCount; k++) {
    const z = place(10, 41, 15);
    if (!z) continue;
    const statueKey = biome.species.find(s => s.toLowerCase().includes('gargoyle'));
    const members = [];
    const count = Math.min(5, 2 + r.int(0, 2) + (stage >= 3 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      let sp = r.pick(biome.species);
      if (sp === statueKey) sp = r.pick(biome.species.filter(s => s !== statueKey));
      members.push(sp);
    }
    const zone = { id: 'z' + oid++, x: z.x, z: z.z, members, covers: [] };
    // Deckung, hinter der die Kreaturen lauern
    const nc = 2 + r.int(0, 1);
    for (let i = 0; i < nc; i++) {
      const a = r() * Math.PI * 2, d = 2.5 + r() * 2.5;
      const kind = r.pick(biome.cover);
      const ox = z.x + Math.cos(a) * d, oz = z.z + Math.sin(a) * d;
      if (kind === 'wall') L.obstacles.push({ kind: 'wall', x: ox, z: oz, len: 3 + r() * 2.5, rot: r() * Math.PI, h: 2 + r() * 1.5 });
      else L.obstacles.push({ kind, x: ox, z: oz, s: 1.3 + r() * 0.5, rot: r() * 6.28 });
      zone.covers.push({ x: ox, z: oz });
    }
    // Wasserspeier stehen als Statuen herum und erwachen
    if (statueKey && r.chance(0.6)) {
      const n = 1 + r.int(0, 1);
      for (let i = 0; i < n; i++) L.statues.push({ id: 'g' + oid++, key: statueKey, x: z.x + r.range(-3, 3), z: z.z + r.range(-3, 3), rot: r() * 6.28 });
    }
    L.zones.push(zone);
  }
  // Boss-Arena: Säulenring mit Öffnung zum Start
  const toStart = Math.atan2(L.start.x - L.lair.x, L.start.z - L.lair.z);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    let da = Math.abs(((a - toStart + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
    if (da < 0.45) continue;
    L.obstacles.push({ kind: biome.pillar, x: L.lair.x + Math.sin(a) * 12.5, z: L.lair.z + Math.cos(a) * 12.5, s: 1.4, rot: a, lair: true });
  }
  for (let k = 0; k < playerCount; k++) {
    const a = toStart + (k - (playerCount - 1) / 2) * 0.5;
    L.bossAltars.push({ id: 'b' + oid++, x: L.lair.x + Math.sin(a) * 3.2, z: L.lair.z + Math.cos(a) * 3.2, item: nextItem() });
  }
  L.portal = { x: L.lair.x, z: L.lair.z };
  // Füllen
  const clear = (x, z, rad) => {
    if (Math.hypot(x - L.start.x, z - L.start.z) < 7 + rad) return false;
    if (Math.hypot(x - L.lair.x, z - L.lair.z) < 10.5 + rad) return false;
    for (const p of pois.slice(2)) if (Math.hypot(x - p.x, z - p.z) < 4.2 + rad) return false;
    for (const o of L.obstacles) if (Math.hypot(x - o.x, z - o.z) < (o.kind === 'wall' ? o.len / 2 : (COLLIDE_R[o.kind] || 1) * (o.s || 1)) + rad + 0.8) return false;
    return true;
  };
  for (const [kind, n] of biome.fill) {
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 20; k++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 44;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        const s = 0.7 + r() * 0.8;
        if (!clear(x, z, (COLLIDE_R[kind] || 1) * s)) continue;
        L.obstacles.push({ kind, x, z, s, rot: r() * 6.28 });
        break;
      }
    }
  }
  // Einzelne Ruinen
  for (let i = 0; i < 5; i++) {
    const a = r() * Math.PI * 2, d = 10 + r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clear(x, z, 2.5)) L.obstacles.push({ kind: 'wall', x, z, len: 3 + r() * 3, rot: r() * Math.PI, h: 1.5 + r() * 2 });
  }
  // Kollisionskreise
  for (const o of L.obstacles) {
    if (o.kind === 'wall') {
      const dx = Math.cos(o.rot), dz = -Math.sin(o.rot);
      for (let t = -o.len / 2 + 0.3; t <= o.len / 2 - 0.3 + 1e-6; t += 0.7) L.colliders.push({ x: o.x + dx * t, z: o.z + dz * t, r: 0.5 });
    } else if (COLLIDE_R[o.kind]) L.colliders.push({ x: o.x, z: o.z, r: COLLIDE_R[o.kind] * (o.s || 1) });
  }
  for (const s of L.statues) L.colliders.push({ x: s.x, z: s.z, r: 0.5, statue: s.id });
  return L;
}

export function resolveCollision(pos, radius, colliders, R = WORLD_R) {
  const d = Math.hypot(pos.x, pos.z);
  if (d > R - radius) { const k = (R - radius) / d; pos.x *= k; pos.z *= k; }
  let hit = false;
  for (const c of colliders) {
    if (c.off) continue;
    const dx = pos.x - c.x, dz = pos.z - c.z;
    if (Math.abs(dx) > c.r + radius || Math.abs(dz) > c.r + radius) continue;
    const dist = Math.hypot(dx, dz), min = c.r + radius;
    if (dist < min && dist > 1e-6) { pos.x = c.x + dx / dist * min; pos.z = c.z + dz / dist * min; hit = true; }
  }
  return hit;
}

// Sichtlinie (für Hinterhalte): ist der Punkt hinter einem Hindernis versteckt?
export function blocked(ax, az, bx, bz, colliders) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  for (const c of colliders) {
    if (c.r < 0.6) continue;
    const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / L2));
    const px = ax + dx * t - c.x, pz = az + dz * t - c.z;
    if (px * px + pz * pz < c.r * c.r * 0.8 && t > 0.05 && t < 0.95) return true;
  }
  return false;
}

// ================================================================ Optik
const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
function glowSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity, fog: false }));
  s.scale.setScalar(size); return s;
}
function skyDome(top, bottom) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 1.6 + 0.25, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, h), 1.0); }',
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 12), mat); m.renderOrder = -10;
  return m;
}
function noiseTexture(c1, c2, seed, scale = 1) {
  const r = makeRng(seed);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) { g.fillStyle = c2; g.globalAlpha = r() * 0.6; g.beginPath(); g.arc(r() * 128, r() * 128, r() * 10 * scale + 2, 0, 6.3); g.fill(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function instanced(geo, mat, list, group) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  list.forEach((o, i) => { q.setFromAxisAngle(up, o.rot || 0); m4.compose(p.set(o.x, o.y || 0, o.z), q, s.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1)); im.setMatrixAt(i, m4); });
  group.add(im); return im;
}

export function buildStageVisual(L) {
  const B = L.biome;
  const group = new THREE.Group();
  const emitters = [], flicker = [], anims = [];
  const r = makeRng(L.seed ^ 0x5bd1e995);
  const keep = (o) => { o.userData.keep = true; return o; };
  group.add(keep(skyDome(B.sky[0], B.sky[1])));
  if (B.moon) { const m = keep(glowSprite(B.moon, 30)); m.position.set(-60, 70, -110); group.add(m); const core = new THREE.Mesh(new THREE.CircleGeometry(5, 24), basic(0xeef6ff, { fog: false })); core.position.set(-60, 70, -112); core.lookAt(0, 0, 0); group.add(core); }
  if (B.sunSprite) { const s = keep(glowSprite(B.sunSprite, 45)); s.position.set(70, 60, -120); group.add(s); }
  if (B.stars) {
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = r() * 6.28, e = r() * 1.4 - 0.4, d = 170; pos[i * 3] = Math.cos(a) * Math.cos(e) * d; pos[i * 3 + 1] = Math.sin(e) * d; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * d; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    group.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, sizeAttenuation: true, fog: false })));
  }
  // Boden
  const groundR = B.island ? 52 : 85;
  const gGeo = new THREE.CircleGeometry(groundR, 96, 0, Math.PI * 2).rotateX(-Math.PI / 2);
  const gCol = []; const gp = gGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) { const c = new THREE.Color(B.ground[0]).lerp(new THREE.Color(B.ground[1]), r()).offsetHSL(0, 0, (r() - 0.5) * 0.05); gCol.push(c.r, c.g, c.b); }
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(gCol, 3));
  const groundTex = noiseTexture('#' + new THREE.Color(B.ground[0]).getHexString(), '#' + new THREE.Color(B.ground[2]).getHexString(), L.seed, 1);
  groundTex.repeat.set(26, 26);
  group.add(new THREE.Mesh(gGeo, new THREE.MeshLambertMaterial({ vertexColors: true, map: groundTex })));
  // Flecken
  const patchGeo = new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2);
  const patches = []; for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 46; patches.push({ x: Math.cos(a) * d, y: 0.01 + i * 0.0003, z: Math.sin(a) * d, s: 1 + r() * 3.5 }); }
  instanced(patchGeo, lam(B.ground[2], { transparent: true, opacity: 0.55, depthWrite: false }), patches, group);
  if (B.island) {
    const under = new THREE.Mesh(new THREE.ConeGeometry(groundR, 40, 24, 1, true).rotateX(Math.PI).translate(0, -20.05, 0), lam(0x3a3050, { side: THREE.DoubleSide }));
    group.add(under);
    for (let i = 0; i < 24; i++) { const a = r() * 6.28, d = 60 + r() * 60; const isl = keep(new THREE.Mesh(new THREE.ConeGeometry(2 + r() * 5, 4 + r() * 8, 7).rotateX(Math.PI), lam(0x4a4060))); isl.position.set(Math.cos(a) * d, -5 + r() * 30, Math.sin(a) * d); group.add(isl); const top = keep(new THREE.Mesh(new THREE.CylinderGeometry(isl.geometry.parameters.radius, isl.geometry.parameters.radius, 0.6, 7), lam(0x4a7a5a))); top.position.copy(isl.position).add(new THREE.Vector3(0, isl.geometry.parameters.height / 2, 0)); group.add(top); anims.push((t) => { isl.position.y += Math.sin(t * 0.5 + i) * 0.002; top.position.y = isl.position.y + isl.geometry.parameters.height / 2; }); }
    // Runensteine am Rand
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; const st = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 0.4), lam(0x8a8aa8)); st.position.set(Math.sin(a) * 47.5, 1.1, Math.cos(a) * 47.5); st.rotation.y = a; group.add(st); const g = glowSprite(0x9ad0ff, 1.2, 0.8); g.position.set(st.position.x, 2.4, st.position.z); group.add(g); }
  }
  if (B.cave) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x1a1428, { side: THREE.BackSide }));
    dome.scale.y = 0.35; group.add(dome);
    const stal = []; for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 60; stal.push({ x: Math.cos(a) * d, y: 22 - (d / 70) ** 2 * 16, z: Math.sin(a) * d, s: 0.8 + r() * 2, rot: r() * 6 }); }
    instanced(new THREE.ConeGeometry(0.8, 5, 6).rotateX(Math.PI).translate(0, -2.5, 0), lam(0x2a2440), stal, group);
  }

  // ---- Hindernisse nach Art
  const byKind = {};
  for (const o of L.obstacles) (byKind[o.kind] ||= []).push(o);
  // Randdekoration (nur Optik)
  const edge = [];
  if (B.edge !== 'none') for (let i = 0; i < 220; i++) { const a = r() * 6.28, d = 47 + r() * 22; edge.push({ kind: B.edge, x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.9 + r() * 0.9, rot: r() * 6 }); }
  for (const e of edge) (byKind[e.kind] ||= []).push(e);

  const trees = byKind.tree || [];
  if (trees.length) {
    instanced(new THREE.CylinderGeometry(0.16, 0.28, 3, 6).translate(0, 1.5, 0), lam(0x4a3222), trees, group);
    instanced(new THREE.ConeGeometry(1.7, 3.4, 7).translate(0, 4.2, 0), lam(0x173f2a), trees, group);
    instanced(new THREE.ConeGeometry(1.25, 2.6, 7).translate(0, 5.9, 0), lam(0x1e4d31), trees, group);
  }
  for (const o of byKind.bigtree || []) {
    const t = new THREE.Group(); t.position.set(o.x, 0, o.z); t.rotation.y = o.rot; t.scale.setScalar(o.s || 1);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 5, 7).translate(0, 2.5, 0), lam(0x3a2818)); t.add(trunk);
    for (let k = 0; k < 4; k++) { const root = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.6, 5), lam(0x3a2818)); root.position.set(Math.cos(k * 1.6) * 0.8, 0.3, Math.sin(k * 1.6) * 0.8); root.rotation.set(Math.sin(k * 1.6) * 1.1, 0, -Math.cos(k * 1.6) * 1.1); t.add(root); }
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8 + (k % 2) * 0.6, 0), lam(k % 2 ? 0x1f4a2a : 0x173a22)); c.position.set(Math.cos(k * 2) * 1.4, 5.5 + (k % 3) * 0.8, Math.sin(k * 2) * 1.4); t.add(c); }
    group.add(t);
  }
  for (const o of byKind.deadtree || []) {
    const t = new THREE.Group(); t.position.set(o.x, 0, o.z); t.rotation.y = o.rot; t.scale.setScalar(o.s || 1);
    const m = lam(0x2e2a22);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 4.2, 6).translate(0, 2.1, 0), m); trunk.rotation.z = 0.1; t.add(trunk);
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.1, 1.8, 4).translate(0, 0.9, 0), m); b.position.y = 2 + k * 0.5; b.rotation.set(0.9 + r() * 0.4, k * 1.7, 0); t.add(b); }
    if (r() < 0.4) { const moss = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.2, 5, 1, true), lam(0x5a6a3a, { side: THREE.DoubleSide })); moss.position.set(0.4, 2.8, 0); moss.rotation.x = Math.PI; t.add(moss); }
    group.add(t);
  }
  const rocks = byKind.rock || [];
  instanced(new THREE.DodecahedronGeometry(1, 0), lam(B.key === 'vulkan' ? 0x2a2224 : B.key === 'kristall' ? 0x3a3458 : B.key === 'berg' ? 0x8a8a8a : 0x5b5f66), rocks.map(o => ({ ...o, y: 0.35 * (o.s || 1), sx: (o.s || 1) * 1.3, sy: (o.s || 1) * 0.9, sz: (o.s || 1) * 1.1 })), group);
  for (const o of byKind.spire || []) {
    const s = o.s || 1;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(1.9 * s, (7 + r() * 7) * s, 7), lam(0x7a7a80)); sp.position.set(o.x, sp.geometry.parameters.height / 2 - 0.2, o.z); sp.rotation.y = o.rot; group.add(sp);
    const snow = new THREE.Mesh(new THREE.ConeGeometry(0.75 * s, 2.2 * s, 7), lam(0xeef2f8)); snow.position.set(o.x, sp.geometry.parameters.height - 1.2 * s, o.z); snow.rotation.y = o.rot; group.add(snow);
  }
  for (const o of byKind.column || []) {
    const s = o.s || 1, broken = !o.lair && r() < 0.5;
    const h = broken ? 1.5 + r() * 2 : 5.5;
    const mat = lam(B.key === 'himmel' ? 0xd8d8f0 : 0x9a9088);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.58 * s, h, 10), mat); c.position.set(o.x, h / 2, o.z); group.add(c);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.4 * s, 0.4, 1.4 * s), mat); b.position.set(o.x, 0.2, o.z); group.add(b);
    if (!broken) { const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4 * s, 0.35, 1.4 * s), mat); cap.position.set(o.x, h, o.z); group.add(cap); }
    if (B.key === 'himmel' && !broken) { const g = glowSprite(0xb0d0ff, 1.5, 0.7); g.position.set(o.x, h + 0.6, o.z); group.add(g); }
  }
  for (const o of byKind.obsidian || []) {
    const s = o.s || 1;
    const t = new THREE.Group(); t.position.set(o.x, 0, o.z); t.rotation.y = o.rot;
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.6 * s, (2.5 + r() * 3) * s, 5), lam(0x15101a)); sp.position.set((r() - 0.5) * s, sp.geometry.parameters.height / 2 - 0.2, (r() - 0.5) * s); sp.rotation.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); t.add(sp); }
    const crack = new THREE.Mesh(new THREE.OctahedronGeometry(0.25 * s), basic(0xff5a10)); crack.position.y = 0.3; t.add(crack);
    group.add(t);
  }
  const lavaTex = noiseTexture('#ff5a10', '#ffd040', L.seed + 3, 1.5); lavaTex.repeat.set(2, 2);
  for (const o of byKind.lavapool || []) {
    const s = o.s || 1;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6 * s, 18).rotateX(-Math.PI / 2), basic(0xffffff, { map: lavaTex })); pool.position.set(o.x, 0.03, o.z); group.add(pool);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6 * s, 0.35, 5, 18).rotateX(Math.PI / 2), lam(0x2a1a18)); rim.position.set(o.x, 0.05, o.z); group.add(rim);
    emitters.push({ pos: new THREE.Vector3(o.x, 0.2, o.z), color: 0xff7a20, rate: 3, opts: { speed: 0.6, life: 2, gravity: -1.2, jitter: 3 * s } });
  }
  if (byKind.lavapool) anims.push((t) => { lavaTex.offset.set(t * 0.02, t * 0.013); });
  const waterMat = lam(0x1a3a3a, { transparent: true, opacity: 0.85 });
  for (const o of byKind.pool || []) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2 * (o.s || 1), 16).rotateX(-Math.PI / 2), waterMat); pool.position.set(o.x, 0.02, o.z); pool.scale.z = 0.7; pool.rotation.y = o.rot; group.add(pool);
    for (let k = 0; k < 6; k++) { const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.2, 3).translate(0, 0.6, 0), lam(0x6a7a3a)); const a = r() * 6.28; reed.position.set(o.x + Math.cos(a) * 2.2 * (o.s || 1), 0, o.z + Math.sin(a) * 1.6 * (o.s || 1)); reed.rotation.z = (r() - 0.5) * 0.4; group.add(reed); }
  }
  for (const o of byKind.crystal || []) {
    const s = o.s || 1, col = r() < 0.6 ? 0x48e0ff : 0xd060ff;
    const t = new THREE.Group(); t.position.set(o.x, 0, o.z);
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.6 * s, 0), basic(col, { transparent: true, opacity: 0.85 })); c.scale.set(0.6, 2 + r() * 2.5, 0.6); c.position.set((r() - 0.5) * s, c.scale.y * 0.4 * s, (r() - 0.5) * s); c.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6); t.add(c); }
    const g = glowSprite(col, 4 * s, 0.7); g.position.y = 1.2; t.add(g);
    group.add(t);
  }
  const stal = byKind.stalagmite || [];
  instanced(new THREE.ConeGeometry(0.7, 3.2, 6).translate(0, 1.5, 0), lam(0x3a3458), stal, group);
  for (const o of byKind.startree || []) {
    const s = o.s || 1;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.22 * s, 3.5 * s, 6).translate(0, 1.75 * s, 0), lam(0xe8e8f8)); trunk.position.set(o.x, 0, o.z); group.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 * s, 0), basic(0x6a8aff, { transparent: true, opacity: 0.8 })); crown.position.set(o.x, 4 * s, o.z); group.add(crown);
    if (r() < 0.35) { const g = glowSprite(0x9ab0ff, 3 * s, 0.6); g.position.copy(crown.position); group.add(g); }
  }
  // Ruinenmauern
  const wallMat = lam(B.key === 'himmel' ? 0xc8c8e0 : B.key === 'vulkan' ? 0x3a2a28 : B.key === 'kristall' ? 0x4a4466 : 0x7a7268);
  for (const o of byKind.wall || []) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(o.len, o.h, 0.8), wallMat); w.position.set(o.x, o.h / 2, o.z); w.rotation.y = o.rot; group.add(w);
    const n = Math.floor(o.len / 1.2);
    for (let k = 0; k < n; k++) if (r() < 0.6) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5 + r() * 0.6, 0.85), wallMat); b.position.set(-o.len / 2 + 0.6 + k * 1.2, o.h / 2 + 0.25, 0); w.add(b); }
    if (r() < 0.5) { const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), wallMat); rubble.position.set(o.x + Math.sin(o.rot) * 1.0, 0.25, o.z + Math.cos(o.rot) * 1.0); group.add(rubble); }
  }
  // Leuchtpilze / Schilf als Deko
  if (B.key === 'wald' || B.key === 'moor') {
    const capGeo = new THREE.SphereGeometry(0.12, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), stemGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.16, 5).translate(0, 0.08, 0);
    for (let i = 0; i < 70; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 45, col = B.key === 'moor' ? 0xb0ff60 : (r() < 0.5 ? 0x4ff0e0 : 0xb070ff);
      const mush = new THREE.Group(); mush.add(new THREE.Mesh(stemGeo, lam(0xd8d0c0)));
      const cap = new THREE.Mesh(capGeo, basic(col)); cap.position.y = 0.15; mush.add(cap);
      if (i % 4 === 0) { const g = glowSprite(col, 0.8, 0.8); g.position.y = 0.2; mush.add(g); }
      mush.scale.setScalar(0.6 + r() * 1.4); mush.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); group.add(mush);
    }
  }
  // Glühwürmchen / Glut / Sternenstaub
  const ffN = 140, ffPos = new Float32Array(ffN * 3), ffSeed = [];
  for (let i = 0; i < ffN; i++) ffSeed.push([r() * 90 - 45, 0.3 + r() * 4, r() * 90 - 45, r() * 6]);
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffCol = { wald: 0xd9ff7a, moor: 0x9aff9a, berg: 0xffffff, vulkan: 0xff8a30, kristall: 0x8ad0ff, himmel: 0xc0d0ff }[B.key];
  const ff = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: ffCol, size: B.key === 'berg' ? 0.07 : 0.13, map: GLOW, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  ff.frustumCulled = false; group.add(ff);
  const rising = B.key === 'vulkan' || B.key === 'berg';
  anims.push((t) => {
    for (let i = 0; i < ffN; i++) {
      const [x, y, z, ph] = ffSeed[i];
      ffPos[i * 3] = x + Math.sin(t * 0.3 + ph) * 1.5;
      ffPos[i * 3 + 1] = rising ? (y + t * (B.key === 'berg' ? -0.6 : 0.5) * (0.5 + ph / 6)) % 6 + (B.key === 'berg' ? 6 : 0) : y + Math.sin(t * 0.7 + ph * 2) * 0.4;
      ffPos[i * 3 + 2] = z + Math.cos(t * 0.25 + ph) * 1.5;
    }
    ffGeo.attributes.position.needsUpdate = true;
  });
  // Startkreis
  const runeRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.42, 40).rotateX(-Math.PI / 2), basic(0x9a7aff, { transparent: true, opacity: 0.3 }));
  runeRing.position.set(L.start.x, 0.03, L.start.z); group.add(runeRing);
  // Boss-Lichtsäule (über die ganze Karte sichtbar)
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 80, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4a6a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  beam.position.set(L.lair.x, 40, L.lair.z); group.add(keep(beam));
  const lairRing = new THREE.Mesh(new THREE.RingGeometry(10.5, 11, 64).rotateX(-Math.PI / 2), basic(0xff4a6a, { transparent: true, opacity: 0.35 }));
  lairRing.position.set(L.lair.x, 0.03, L.lair.z); group.add(keep(lairRing));
  mergeStatic(group);
  anims.push((t) => { beam.material.opacity = 0.15 + Math.sin(t * 2) * 0.06; });

  // Licht
  group.add(new THREE.HemisphereLight(B.hemi[0], B.hemi[1], B.hemi[2]));
  const sun = new THREE.DirectionalLight(B.sun[0], B.sun[1]); sun.position.set(-6, 10, -8); group.add(sun);

  return {
    group, emitters, flicker, beam, lairRing,
    fog: new THREE.FogExp2(B.fog[0], B.fog[1]),
    update(dt, t) { for (const a of anims) a(t, dt); },
  };
}
