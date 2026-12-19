import * as THREE from 'three';
import { GLOW } from './fx.js';

export const ARENA_R = 15;

// Zufallszahlen mit festem Startwert, damit jedes Gebiet immer gleich aussieht
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function lambert(color, extra = {}) { return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }); }
function basic(color, extra = {}) { return new THREE.MeshBasicMaterial({ color, ...extra }); }

function skyDome(top, bottom) {
  const geo = new THREE.SphereGeometry(180, 24, 12);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 1.6 + 0.25, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, h), 1.0); }',
  });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = -10;
  return m;
}

function stoneTexture(base, mortar, rows = 8, seed = 1) {
  const r = rng(seed);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  const h = 256 / rows;
  for (let y = 0; y < rows; y++) {
    const off = (y % 2) * h;
    for (let x = -1; x < 256 / (h * 2) + 1; x++) {
      const col = new THREE.Color(base).offsetHSL(0, 0, (r() - 0.5) * 0.12);
      g.fillStyle = '#' + col.getHexString();
      g.fillRect(x * h * 2 + off + 2, y * h + 2, h * 2 - 4, h - 4);
    }
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.15})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function glowSprite(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  s.scale.setScalar(size);
  return s;
}

function flame(group, x, y, z, emitters, color = 0xff8a2a, light = null) {
  const s = glowSprite(color, 0.9); s.position.set(x, y, z); group.add(s);
  emitters.push({ pos: new THREE.Vector3(x, y, z), color, rate: 14, opts: { speed: 0.5, life: 0.7, gravity: -1.6, spread: 0.6, drag: 1, jitter: 0.2 } });
  return { sprite: s, light, base: light ? light.intensity : 0 };
}

// Freie Zone vor dem Startpunkt (Truhe, Schrein, Portal) – dort keine Hindernisse
function inFreeZone(x, z) { return (Math.abs(x) < 5 && z < 1 && z > -13) || Math.hypot(x, z) < 3.5; }

function spawnRing(count, r, seed) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  return pts;
}

// ------------------------------------------------------------------ WALD
function buildForest() {
  const group = new THREE.Group();
  const colliders = [], emitters = [], torches = [];
  const r = rng(7);
  group.add(skyDome(0x040814, 0x163234));
  // Mond
  const moon = glowSprite(0xcfe6ff, 30); moon.position.set(-60, 70, -110); group.add(moon);
  const moonCore = new THREE.Mesh(new THREE.CircleGeometry(5, 24), basic(0xeef6ff, { fog: false }));
  moonCore.position.set(-60, 70, -112); moonCore.lookAt(0, 0, 0); group.add(moonCore);

  // Boden mit Hügeln außerhalb der Arena
  const gGeo = new THREE.PlaneGeometry(140, 140, 70, 70); gGeo.rotateX(-Math.PI / 2);
  const pos = gGeo.attributes.position; const cols = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x, z);
    const hill = d > ARENA_R + 2 ? (d - ARENA_R - 2) * 0.12 * (0.6 + 0.4 * Math.sin(x * 0.2) * Math.cos(z * 0.17)) : 0;
    pos.setY(i, hill + (r() - 0.5) * 0.06);
    const c = new THREE.Color(0x1f3d22).offsetHSL((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.06);
    if (r() < 0.15) c.set(0x3a3020);
    cols.push(c.r, c.g, c.b);
  }
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  gGeo.computeVertexNormals();
  group.add(new THREE.Mesh(gGeo, lambert(0xffffff, { vertexColors: true })));

  // Bäume (instanziert)
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 3, 6).translate(0, 1.5, 0);
  const crownGeo = new THREE.ConeGeometry(1.7, 3.4, 7).translate(0, 4.2, 0);
  const crown2Geo = new THREE.ConeGeometry(1.25, 2.6, 7).translate(0, 5.9, 0);
  const trees = [];
  for (let i = 0; i < 170; i++) {
    const a = r() * Math.PI * 2, d = ARENA_R + 0.5 + r() * 40;
    trees.push([Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 0.9]);
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, d = 5 + r() * 8;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (inFreeZone(x, z)) continue;
    trees.push([x, z, 0.9 + r() * 0.4]);
    colliders.push({ x, z, r: 0.45 });
  }
  const trunkM = new THREE.InstancedMesh(trunkGeo, lambert(0x4a3222), trees.length);
  const crownM = new THREE.InstancedMesh(crownGeo, lambert(0x173f2a), trees.length);
  const crown2M = new THREE.InstancedMesh(crown2Geo, lambert(0x1e4d31), trees.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  trees.forEach(([x, z, sc], i) => {
    const d = Math.hypot(x, z);
    const y = d > ARENA_R + 2 ? (d - ARENA_R - 2) * 0.12 * (0.6 + 0.4 * Math.sin(x * 0.2) * Math.cos(z * 0.17)) : 0;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6);
    m.compose(p.set(x, y - 0.1, z), q, s.set(sc, sc * (0.9 + r() * 0.3), sc));
    trunkM.setMatrixAt(i, m); crownM.setMatrixAt(i, m); crown2M.setMatrixAt(i, m);
  });
  group.add(trunkM, crownM, crown2M);

  // Felsen
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = lambert(0x5b5f66);
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = 4 + r() * 11;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (inFreeZone(x, z)) continue;
    const sc = 0.3 + r() * 0.6;
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(x, sc * 0.4, z); rock.scale.set(sc * 1.3, sc, sc); rock.rotation.set(r(), r() * 6, r());
    group.add(rock);
    if (sc > 0.5) colliders.push({ x, z, r: sc * 1.1 });
  }

  // Leuchtpilze
  const capGeo = new THREE.SphereGeometry(0.12, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const stemGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.16, 5).translate(0, 0.08, 0);
  const stemMat = lambert(0xd8d0c0);
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, d = 3 + r() * 14;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const col = r() < 0.5 ? 0x4ff0e0 : 0xb070ff;
    const mush = new THREE.Group();
    mush.add(new THREE.Mesh(stemGeo, stemMat));
    const cap = new THREE.Mesh(capGeo, basic(col)); cap.position.y = 0.15; mush.add(cap);
    if (i % 3 === 0) { const gl = glowSprite(col, 0.8); gl.position.y = 0.2; mush.add(gl); }
    const sc = 0.6 + r() * 1.2; mush.scale.setScalar(sc);
    mush.position.set(x, 0, z);
    group.add(mush);
  }

  // Glühwürmchen
  const ffN = 90, ffPos = new Float32Array(ffN * 3), ffSeed = [];
  for (let i = 0; i < ffN; i++) ffSeed.push([r() * 40 - 20, 0.4 + r() * 3, r() * 40 - 20, r() * 6]);
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ff = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: 0xd9ff7a, size: 0.12, map: GLOW, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  ff.frustumCulled = false; group.add(ff);

  group.add(new THREE.HemisphereLight(0x7088b8, 0x1a2a1a, 1.6));
  const moonLight = new THREE.DirectionalLight(0xa8c0ff, 1.4); moonLight.position.set(-6, 10, -8); group.add(moonLight);

  return {
    name: 'Dunkelwald', key: 'wald', group, colliders, emitters, torches,
    fog: new THREE.FogExp2(0x0b1a1e, 0.032),
    spawnPoints: spawnRing(10, 12.5),
    update(dt, t) {
      for (let i = 0; i < ffN; i++) {
        const [x, y, z, ph] = ffSeed[i];
        ffPos[i * 3] = x + Math.sin(t * 0.3 + ph) * 1.5;
        ffPos[i * 3 + 1] = y + Math.sin(t * 0.7 + ph * 2) * 0.4;
        ffPos[i * 3 + 2] = z + Math.cos(t * 0.25 + ph) * 1.5;
      }
      ffGeo.attributes.position.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ BURG
function buildCastle() {
  const group = new THREE.Group();
  const colliders = [], emitters = [], torches = [];
  const r = rng(21);
  group.add(skyDome(0x1b1240, 0xd77a45));
  const sun = glowSprite(0xffa060, 40); sun.position.set(80, 12, -120); group.add(sun);

  const floorTex = stoneTexture(0x77706a, '#3a3532', 8, 3); floorTex.repeat.set(18, 18);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), lambert(0xffffff, { map: floorTex, flatShading: false }));
  group.add(floor);

  const wallTex = stoneTexture(0x8a8178, '#45403b', 6, 5);
  const R = ARENA_R + 2.2, sides = 8;
  const segLen = 2 * R * Math.tan(Math.PI / sides) + 0.4;
  const wallTexS = wallTex.clone(); wallTexS.repeat.set(4, 2); wallTexS.needsUpdate = true;
  const wallMat = lambert(0xffffff, { map: wallTexS, flatShading: false });
  const crenGeo = new THREE.BoxGeometry(0.9, 0.8, 1.6);
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(segLen, 7, 1.5), wallMat);
    wall.position.set(Math.sin(a) * R, 3.5, Math.cos(a) * R);
    wall.rotation.y = a;
    group.add(wall);
    for (let k = -3; k <= 3; k++) {
      const c = new THREE.Mesh(crenGeo, wallMat);
      c.position.set(k * 1.8, 3.9, 0); wall.add(c);
    }
    // Banner
    if (i % 2 === 0) {
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.4), lambert(0x8e1b22, { side: THREE.DoubleSide }));
      banner.position.set(0, 1.3, -0.8); banner.rotation.y = Math.PI; wall.add(banner);
      const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.45, 6), basic(0xe2b84a));
      emblem.position.set(0, 1.6, -0.81); emblem.rotation.y = Math.PI; wall.add(emblem);
    } else {
      // Fackeln an den Wänden
      const tx = Math.sin(a) * (R - 0.9), tz = Math.cos(a) * (R - 0.9);
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 5), lambert(0x3a2a1a));
      holder.position.set(tx, 2.6, tz); group.add(holder);
      torches.push(flame(group, tx, 2.95, tz, emitters));
    }
    // Türme
    if (i % 2 === 1) {
      const ta = (i / sides) * Math.PI * 2;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 12, 10), wallMat);
      tower.position.set(Math.sin(ta) * (R + 0.6), 6, Math.cos(ta) * (R + 0.6)); group.add(tower);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4, 10), lambert(0x5a2030));
      roof.position.set(tower.position.x, 14, tower.position.z); group.add(roof);
      const win = glowSprite(0xffb050, 1.2); win.position.set(tower.position.x * 0.94, 8, tower.position.z * 0.94); group.add(win);
    }
  }

  // Säulen
  const pillarMat = lambert(0x9a9088);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.sin(a) * 9, z = Math.cos(a) * 9;
    if (inFreeZone(x, z)) continue;
    const broken = i % 2 === 0;
    const h = broken ? 2.2 + r() * 1.5 : 5.5;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, h, 8), pillarMat);
    p.position.set(x, h / 2, z); group.add(p);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 1.6), pillarMat); base.position.set(x, 0.2, z); group.add(base);
    colliders.push({ x, z, r: 0.85 });
    if (broken) {
      const chunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 8), pillarMat);
      chunk.position.set(x + 1.3, 0.5, z + 0.4); chunk.rotation.z = Math.PI / 2; chunk.rotation.y = r() * 3; group.add(chunk);
    }
  }

  // Feuerschalen mit Licht
  for (const [x, z] of [[-6, 3], [6, 3]]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.25, 0.4, 10), lambert(0x3d3530));
    bowl.position.set(x, 1.1, z); group.add(bowl);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.9, 6), lambert(0x2d2520)); leg.position.set(x, 0.45, z); group.add(leg);
    const light = new THREE.PointLight(0xff8a3a, 6, 16, 1); light.position.set(x, 2, z); group.add(light);
    torches.push(flame(group, x, 1.45, z, emitters, 0xff7a20, light));
    emitters[emitters.length - 1].rate = 30;
    colliders.push({ x, z, r: 0.7 });
  }

  // Kisten und Fässer
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2, d = 11 + r() * 3;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (inFreeZone(x, z)) continue;
    const crate = r() < 0.5;
    const o = crate ? new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), lambert(0x7a5530)) : new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 10), lambert(0x6a4528));
    o.position.set(x, crate ? 0.45 : 0.5, z); o.rotation.y = r() * 3; group.add(o);
    colliders.push({ x, z, r: 0.6 });
  }

  group.add(new THREE.HemisphereLight(0xffc8a0, 0x3a2a40, 1.3));
  const sunL = new THREE.DirectionalLight(0xffa070, 1.6); sunL.position.set(8, 5, -10); group.add(sunL);

  return {
    name: 'Verfallene Burg', key: 'burg', group, colliders, emitters, torches,
    fog: new THREE.FogExp2(0x3a2238, 0.022),
    spawnPoints: spawnRing(10, 12.8),
    update() {},
  };
}

// ------------------------------------------------------------------ GRUFT
function buildCrypt() {
  const group = new THREE.Group();
  const colliders = [], emitters = [], torches = [];
  const r = rng(99);
  group.add(skyDome(0x040208, 0x120a1e));

  const floorTex = stoneTexture(0x3a3646, '#17141f', 10, 11); floorTex.repeat.set(16, 16);
  group.add(new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), lambert(0xffffff, { map: floorTex, flatShading: false })));

  // Rundmauer
  const wallTex = stoneTexture(0x4a4458, '#1c1826', 7, 13); wallTex.repeat.set(16, 2);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(ARENA_R + 2.5, ARENA_R + 2.5, 10, 40, 1, true), lambert(0xffffff, { map: wallTex, side: THREE.BackSide, flatShading: false }));
  wall.position.y = 5; group.add(wall);

  // Säulen
  const pMat = lambert(0x5a5368);
  const addPillar = (x, z, h = 9) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 1.1), pMat); p.position.set(x, h / 2, z); group.add(p);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), pMat); cap.position.set(x, 0.2, z); group.add(cap);
    colliders.push({ x, z, r: 0.85 });
  };
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const x = Math.sin(a) * 7.5, z = Math.cos(a) * 7.5;
    if (!inFreeZone(x, z)) addPillar(x, z);
  }

  // Sarkophage
  const sarcMat = lambert(0x6a6478);
  for (const [x, z, rot] of [[-10, 3, 0.3], [10, 2, -0.4], [-6, 10, 1.2], [6, 10.5, -1.1], [0, 12.5, 1.57]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 2.3), sarcMat); s.position.set(x, 0.45, z); s.rotation.y = rot; group.add(s);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 2.45), lambert(0x7a7488)); lid.position.set(x, 1.0, z); lid.rotation.y = rot; group.add(lid);
    colliders.push({ x, z, r: 1.1 });
    // Kerzen
    for (let k = 0; k < 2; k++) {
      const cx = x + (k ? 0.9 : -0.9) * Math.cos(rot), cz = z - (k ? 0.9 : -0.9) * Math.sin(rot);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 6), lambert(0xe8e0c8)); candle.position.set(cx, 0.15, cz); group.add(candle);
      const fl = glowSprite(0xffb060, 0.35); fl.position.set(cx, 0.36, cz); group.add(fl);
      torches.push({ sprite: fl, light: null, base: 0 });
    }
  }

  // Kristalle
  const crystalGeo = new THREE.OctahedronGeometry(0.5, 0);
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2, d = 13 + r() * 3.3;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const col = r() < 0.6 ? 0x48e0ff : 0xd060ff;
    const cl = new THREE.Group();
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const c = new THREE.Mesh(crystalGeo, basic(col, { transparent: true, opacity: 0.85 }));
      c.scale.set(0.5 + r() * 0.4, 1.5 + r() * 2.5, 0.5 + r() * 0.4);
      c.position.set((r() - 0.5) * 0.8, c.scale.y * 0.35, (r() - 0.5) * 0.8);
      c.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6);
      cl.add(c);
    }
    const gl = glowSprite(col, 3.5); gl.position.y = 0.8; cl.add(gl);
    cl.position.set(x, 0, z);
    group.add(cl);
  }

  // Schwebende Seelenlichter
  for (let i = 0; i < 6; i++) emitters.push({ pos: new THREE.Vector3(Math.cos(i) * 14, 0.2, Math.sin(i) * 14), color: 0x7050ff, rate: 3, opts: { speed: 0.3, life: 3, gravity: -0.3, spread: 0.5, drag: 0.5, jitter: 1.5 } });

  group.add(new THREE.HemisphereLight(0x8070c0, 0x100818, 1.4));
  const l1 = new THREE.PointLight(0x40c0ff, 5, 22, 1); l1.position.set(-8, 4, -6); group.add(l1);
  const l2 = new THREE.PointLight(0xc050ff, 5, 22, 1); l2.position.set(8, 4, 6); group.add(l2);

  return {
    name: 'Kristallgruft', key: 'gruft', group, colliders, emitters, torches,
    fog: new THREE.FogExp2(0x0c0716, 0.04),
    spawnPoints: spawnRing(10, 11.5),
    update(dt, t) { l1.intensity = 4.5 + Math.sin(t * 1.3) * 1; l2.intensity = 4.5 + Math.cos(t * 1.1) * 1; },
  };
}

export const AREAS = [buildForest, buildCastle, buildCrypt];
export const AREA_NAMES = ['Dunkelwald', 'Verfallene Burg', 'Kristallgruft'];

// Spieler/Gegner aus Hindernissen und Arena herausdrücken
export function resolveCollision(pos, radius, colliders, arenaR = ARENA_R) {
  const d = Math.hypot(pos.x, pos.z);
  if (d > arenaR - radius) { const k = (arenaR - radius) / d; pos.x *= k; pos.z *= k; }
  for (const c of colliders) {
    const dx = pos.x - c.x, dz = pos.z - c.z, dist = Math.hypot(dx, dz), min = c.r + radius;
    if (dist < min && dist > 1e-6) { pos.x = c.x + dx / dist * min; pos.z = c.z + dz / dist * min; }
  }
}
