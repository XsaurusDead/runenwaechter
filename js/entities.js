import * as THREE from 'three';
import { GLOW } from './fx.js';
import { resolveCollision } from './world.js';
import { sfx } from './audio.js';

const V = () => new THREE.Vector3();
const tmp = V(), tmp2 = V();

function lam(color, extra = {}) { return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }); }
function glowSprite(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  s.scale.setScalar(size); return s;
}

// ------------------------------------------------------------ Gegner-Modelle
function makeSlime(mats) {
  const g = new THREE.Group();
  const bodyMat = lam(0x4fd86a, { transparent: true, opacity: 0.85, emissive: 0x0a3010 }); mats.push(bodyMat);
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), bodyMat);
  body.scale.set(1, 0.75, 1); body.position.y = 0.37; g.add(body);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), lam(0x1d7a30)); core.position.y = 0.33; g.add(core);
  const eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff }), eyeB = new THREE.MeshBasicMaterial({ color: 0x101010 });
  for (const x of [-0.16, 0.16]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), eyeW); e.position.set(x, 0.5, 0.38); g.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), eyeB); p.position.set(x, 0.5, 0.46); g.add(p);
  }
  return { g, parts: { body } };
}

function makeSkeleton(mats) {
  const g = new THREE.Group();
  const bone = lam(0xe2dccb, { emissive: 0x000000 }); mats.push(bone);
  const dark = lam(0x3a3530);
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const skull = add(new THREE.SphereGeometry(0.17, 8, 6), bone, 0, 1.62, 0); skull.scale.set(1, 1.05, 1.1);
  add(new THREE.BoxGeometry(0.2, 0.08, 0.16), bone, 0, 1.47, 0.04);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  add(new THREE.SphereGeometry(0.04, 6, 4), eyeM, -0.065, 1.65, 0.15);
  add(new THREE.SphereGeometry(0.04, 6, 4), eyeM, 0.065, 1.65, 0.15);
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 5), bone, 0, 1.08, 0);
  for (let i = 0; i < 4; i++) { const rib = add(new THREE.TorusGeometry(0.15 - i * 0.015, 0.025, 4, 10, Math.PI * 1.4), bone, 0, 1.3 - i * 0.09, 0.02); rib.rotation.set(Math.PI / 2, 0, Math.PI * 0.8); }
  add(new THREE.BoxGeometry(0.34, 0.1, 0.16), bone, 0, 0.78, 0);
  const limb = new THREE.CylinderGeometry(0.035, 0.03, 0.7, 5).translate(0, -0.35, 0);
  const armL = add(limb, bone, -0.24, 1.4, 0), armR = add(limb, bone, 0.24, 1.4, 0);
  const legL = add(limb, bone, -0.11, 0.76, 0), legR = add(limb, bone, 0.11, 0.76, 0);
  legL.scale.y = legR.scale.y = 1.08;
  // Schwert in der rechten Hand
  const sword = new THREE.Group(); sword.position.set(0, -0.68, 0.05); armR.add(sword);
  add(new THREE.BoxGeometry(0.05, 0.75, 0.015), lam(0x9aa4b0), 0, 0.0, 0.38, sword).rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.2, 0.03, 0.04), dark, 0, 0, 0.0, sword);
  // Schild links
  const shield = add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 8), lam(0x5a3a22), 0, -0.55, 0.12, armL); shield.rotation.x = Math.PI / 2;
  return { g, parts: { armL, armR, legL, legR, skull } };
}

function makeGhost(mats) {
  const g = new THREE.Group();
  const m = lam(0x8a7cff, { transparent: true, opacity: 0.65, emissive: 0x2a1870, side: THREE.DoubleSide }); mats.push(m);
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 10, 1, true), m); body.rotation.x = Math.PI; body.position.y = 0.9; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), m); head.position.y = 1.55; g.add(head);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), lam(0x2a2050, { side: THREE.DoubleSide })); hood.position.y = 1.58; hood.rotation.x = -0.25; g.add(hood);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffe14a });
  for (const x of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), eyeM); e.position.set(x, 1.56, 0.26); g.add(e); }
  const handGlow = glowSprite(0xb070ff, 0.5); handGlow.position.set(0.35, 1.2, 0.25); g.add(handGlow);
  const aura = glowSprite(0x6a50ff, 2.2); aura.position.y = 1.2; aura.material.opacity = 0.35; g.add(aura);
  return { g, parts: { body, handGlow } };
}

function makeGolem(mats, glow) {
  const g = new THREE.Group();
  const stone = lam(glow === 0x60ff70 ? 0x5a6a50 : glow === 0x50e0ff ? 0x4a4a70 : 0x6a5e58, { emissive: 0x000000 }); mats.push(stone);
  const glowM = new THREE.MeshBasicMaterial({ color: glow });
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const torso = add(new THREE.DodecahedronGeometry(0.9, 0), stone, 0, 2.2, 0); torso.scale.set(1.3, 1.1, 0.9);
  add(new THREE.IcosahedronGeometry(0.25, 0), glowM, 0, 2.3, 0.72);
  const head = add(new THREE.BoxGeometry(0.7, 0.55, 0.6), stone, 0, 3.25, 0.1);
  add(new THREE.BoxGeometry(0.45, 0.08, 0.05), glowM, 0, 3.3, 0.41);
  const armGeo = new THREE.BoxGeometry(0.55, 1.5, 0.55).translate(0, -0.7, 0);
  const armL = add(armGeo, stone, -1.35, 2.8, 0), armR = add(armGeo, stone, 1.35, 2.8, 0);
  add(new THREE.DodecahedronGeometry(0.45, 0), stone, 0, -1.5, 0, armL);
  add(new THREE.DodecahedronGeometry(0.45, 0), stone, 0, -1.5, 0, armR);
  const legGeo = new THREE.BoxGeometry(0.6, 1.3, 0.6).translate(0, -0.65, 0);
  const legL = add(legGeo, stone, -0.55, 1.3, 0), legR = add(legGeo, stone, 0.55, 1.3, 0);
  if (glow === 0x60ff70) for (let i = 0; i < 6; i++) { const moss = add(new THREE.IcosahedronGeometry(0.22, 0), lam(0x2f7a2a), (Math.random() - 0.5) * 1.6, 2.6 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8); moss.scale.y = 0.5; }
  if (glow === 0x50e0ff) for (let i = 0; i < 5; i++) { const c = add(new THREE.OctahedronGeometry(0.25, 0), glowM, (Math.random() - 0.5) * 1.4, 2.9 + Math.random() * 0.4, -0.3 - Math.random() * 0.4); c.scale.y = 2.2; c.rotation.z = (Math.random() - 0.5); }
  const aura = glowSprite(glow, 3); aura.position.y = 2.3; aura.material.opacity = 0.4; g.add(aura);
  return { g, parts: { armL, armR, legL, legR, head } };
}

export const ENEMY_DEFS = {
  slime: { name: 'Schleim', hp: 40, speed: 1.7, radius: 0.5, height: 0.8, dmg: 8, range: 1.15, windup: 0.5, xp: 10, gold: [2, 4], make: makeSlime },
  skeleton: { name: 'Skelett', hp: 70, speed: 2.0, radius: 0.4, height: 1.8, dmg: 12, range: 1.45, windup: 0.7, xp: 18, gold: [3, 6], make: makeSkeleton },
  ghost: { name: 'Geist', hp: 55, speed: 2.3, radius: 0.45, height: 1.9, dmg: 10, range: 9, windup: 0.7, xp: 22, gold: [3, 6], make: makeGhost, ranged: true },
  golem: { name: 'Golem', hp: 650, speed: 1.15, radius: 1.2, height: 3.6, dmg: 25, range: 3.8, windup: 1.3, xp: 120, gold: [25, 40], make: makeGolem, boss: true },
};
export const BOSS_NAMES = ['Moosgolem', 'Steinwächter', 'Kristallkoloss'];
const BOSS_GLOW = [0x60ff70, 0xff8a3a, 0x50e0ff];

let nextId = 1;
const barGeo = new THREE.PlaneGeometry(1, 0.1).translate(0.5, 0, 0);

export class Enemy {
  constructor(type, pos, G, area, loop) {
    const def = ENEMY_DEFS[type];
    this.id = nextId++;
    this.type = type; this.def = def;
    this.mats = [];
    const { g, parts } = def.boss ? def.make(this.mats, BOSS_GLOW[area]) : def.make(this.mats);
    this.root = new THREE.Group(); this.root.add(g);
    this.model = g; this.parts = parts;
    this.root.position.copy(pos);
    const hpScale = 1 + 0.25 * area + 0.6 * loop;
    this.maxHp = this.hp = Math.round(def.hp * hpScale);
    this.dmg = def.dmg * (1 + 0.15 * area + 0.3 * loop);
    this.speed = def.speed * (1 + 0.04 * area);
    this.radius = def.radius; this.height = def.height;
    this.name = def.boss ? BOSS_NAMES[area] : def.name;
    this.state = 'spawn'; this.t = 0; this.stateT = 1.0; this.anim = Math.random() * 10;
    this.slowT = 0; this.flashT = 0; this.cool = 1 + Math.random() * 1.5;
    this.strafe = Math.random() < 0.5 ? 1 : -1;
    this.dead = false; this.removed = false;
    this.model.position.y = -this.height;
    // Lebensbalken
    const w = def.boss ? 1.8 : 0.8;
    this.bar = new THREE.Group();
    const bg = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0x1a0808, transparent: true, opacity: 0.75, depthWrite: false }));
    bg.scale.set(w, def.boss ? 1.6 : 1, 1); bg.position.x = -w / 2;
    this.fill = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: def.boss ? 0xff5a2a : 0xe33a3a, depthWrite: false }));
    this.fill.scale.set(w, def.boss ? 1.6 : 1, 1); this.fill.position.set(-w / 2, 0, 0.002);
    this.barW = w;
    this.bar.add(bg, this.fill);
    this.bar.position.y = this.height + (def.boss ? 0.5 : 0.3) + (type === 'ghost' ? 0.6 : 0);
    this.bar.visible = false;
    this.root.add(this.bar);
    G.scene.add(this.root);
    G.fx.emit(tmp.copy(pos).setY(0.2), def.boss ? 80 : 30, 0x9a6aff, { speed: 2.5, life: 0.9, gravity: -2, spread: 0.8, jitter: 0.6 });
    sfx('spawn');
  }

  center(out = new THREE.Vector3()) {
    return out.copy(this.root.position).setY(this.root.position.y + this.model.position.y + this.height * 0.55);
  }

  hurt(amount, G, { color = '#ffe08a', slow = 0, silent = false } = {}) {
    if (this.dead) return;
    amount = Math.round(amount);
    this.hp -= amount;
    this.flashT = 0.12;
    if (slow) this.slowT = Math.max(this.slowT, slow);
    this.bar.visible = true;
    this.fill.scale.x = Math.max(0.001, this.hp / this.maxHp) * this.barW;
    const c = this.center(tmp);
    G.texts.add(String(amount), c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, this.height * 0.4, 0)), color, this.def.boss ? 0.45 : 0.32);
    if (!silent) sfx('hit');
    if (this.hp <= 0) this.die(G);
  }

  die(G) {
    this.dead = true; this.state = 'dead'; this.stateT = 0.7;
    this.bar.visible = false;
    const c = this.center(tmp).clone();
    G.fx.emit(c, this.def.boss ? 160 : 50, this.type === 'slime' ? 0x6aff7a : this.type === 'ghost' ? 0xa080ff : 0xffe0b0, { speed: 4, life: 1.1, gravity: 3, spread: 1 });
    sfx('enemyDie');
    G.onEnemyKilled(this, c);
  }

  setFlash(v) {
    for (const m of this.mats) {
      if (!m.userData.baseEm) m.userData.baseEm = m.emissive.clone();
      if (v > 0) m.emissive.setRGB(0.9, 0.9, 0.9);
      else if (this.slowT > 0) m.emissive.setRGB(0.1, 0.35, 0.7);
      else m.emissive.copy(m.userData.baseEm);
    }
  }

  update(dt, G) {
    this.t += dt; this.anim += dt;
    if (this.flashT > 0) { this.flashT -= dt; this.setFlash(1); if (this.flashT <= 0) this.setFlash(0); }
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0 && this.flashT <= 0) this.setFlash(0); else if (this.flashT <= 0) this.setFlash(0); }
    this.bar.quaternion.copy(G.camQuat).premultiply(tmpQ.copy(this.root.quaternion).invert());

    if (this.state === 'dead') {
      this.stateT -= dt;
      const k = Math.max(0, this.stateT / 0.7);
      this.model.scale.setScalar(0.2 + 0.8 * k);
      this.model.position.y = -this.height * (1 - k) * 0.5;
      if (this.stateT <= 0) { G.scene.remove(this.root); this.removed = true; }
      return;
    }
    if (this.state === 'spawn') {
      this.stateT -= dt;
      const k = 1 - Math.max(0, this.stateT);
      this.model.position.y = -this.height * (1 - k);
      if (Math.random() < 0.5) G.fx.emit(tmp.copy(this.root.position).setY(0.1), 2, 0x9a6aff, { speed: 1.5, life: 0.6, gravity: -2, jitter: this.radius * 2 });
      if (this.stateT <= 0) { this.state = 'chase'; this.model.position.y = 0; }
      return;
    }

    const slowK = this.slowT > 0 ? 0.45 : 1;
    const head = G.playerHead;
    const dx = head.x - this.root.position.x, dz = head.z - this.root.position.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const ux = dx / dist, uz = dz / dist;
    const faceTarget = Math.atan2(dx, dz);
    this.root.rotation.y = lerpAngle(this.root.rotation.y, faceTarget, Math.min(1, dt * 6));

    let mvx = 0, mvz = 0;
    const T = this.type;
    if (this.state === 'chase') {
      this.cool -= dt;
      if (this.def.ranged) {
        // Geist: Abstand halten und seitlich schweben
        const want = 7.5;
        const radial = dist > want + 1.5 ? 1 : dist < want - 1.5 ? -1 : 0;
        mvx = ux * radial - uz * this.strafe * 0.6;
        mvz = uz * radial + ux * this.strafe * 0.6;
        if (Math.random() < dt * 0.3) this.strafe *= -1;
        if (this.cool <= 0 && dist < 14) { this.state = 'windup'; this.stateT = this.def.windup; }
      } else if (this.def.boss) {
        if (dist < 4.2 && this.cool <= 0) { this.state = 'windup'; this.attack = 'slam'; this.stateT = this.def.windup; this.spawnSlamRing(G); sfx('slamWarn'); }
        else if (dist > 6 && this.cool <= -2.5) { this.state = 'windup'; this.attack = 'rock'; this.stateT = 0.9; }
        else { mvx = ux; mvz = uz; }
      } else {
        if (dist < this.def.range && this.cool <= 0) { this.state = 'windup'; this.stateT = this.def.windup; }
        else if (dist > this.def.range * 0.8) { mvx = ux; mvz = uz; }
      }
    } else if (this.state === 'windup') {
      this.stateT -= dt * slowK;
      if (this.stateT <= 0) this.strike(G, dist);
    } else if (this.state === 'recover') {
      this.stateT -= dt;
      if (this.stateT <= 0) this.state = 'chase';
    }

    // Abstand zu anderen Gegnern
    for (const o of G.enemies) {
      if (o === this || o.dead) continue;
      const ox = this.root.position.x - o.root.position.x, oz = this.root.position.z - o.root.position.z;
      const od = Math.hypot(ox, oz), min = this.radius + o.radius + 0.2;
      if (od < min && od > 1e-4) { mvx += ox / od * 1.5; mvz += oz / od * 1.5; }
    }
    const sp = this.speed * slowK;
    const ml = Math.hypot(mvx, mvz);
    if (ml > 1) { mvx /= ml; mvz /= ml; }
    this.root.position.x += mvx * sp * dt;
    this.root.position.z += mvz * sp * dt;
    // nicht in den Spieler laufen
    const ndx = this.root.position.x - head.x, ndz = this.root.position.z - head.z, nd = Math.hypot(ndx, ndz), nmin = this.radius + 0.35;
    if (nd < nmin && nd > 1e-4) { this.root.position.x = head.x + ndx / nd * nmin; this.root.position.z = head.z + ndz / nd * nmin; }
    resolveCollision(this.root.position, this.radius, G.area.colliders, G.arenaR + 1);

    this.animate(dt, ml * slowK, G);
  }

  strike(G, dist) {
    const T = this.type;
    this.state = 'recover';
    this.stateT = this.def.boss ? 1.2 : 0.8;
    this.cool = this.def.ranged ? 2.4 + Math.random() * 1.6 : this.def.boss ? 2.0 : 0.6 + Math.random() * 0.5;
    if (this.def.ranged) {
      const from = this.center(V()).add(V().set(0, 0.2, 0));
      const dir = V().copy(G.playerHead).sub(from).normalize();
      G.spawnEnemyProjectile('orb', from, dir.multiplyScalar(6.5), this.dmg);
      sfx('enemyShoot');
    } else if (this.def.boss) {
      if (this.attack === 'slam') {
        G.fx.emit(tmp.copy(this.root.position).setY(0.2), 120, 0xc0a080, { speed: 7, life: 0.9, gravity: 4, spread: 1 });
        G.shake(0.4);
        sfx('slam');
        if (dist < 4.0) G.hurtPlayer(this.dmg, this.name);
      } else {
        const from = this.root.position.clone().add(V().set(0, 3.6, 0));
        const target = G.playerHead.clone().setY(G.playerHead.y - 0.3);
        const T = 1.3, g = 9.8;
        const vel = target.sub(from).divideScalar(T); vel.y += 0.5 * g * T;
        G.spawnEnemyProjectile('rock', from, vel, this.dmg * 0.6);
        sfx('enemyShoot');
      }
    } else {
      if (dist < this.def.range + 0.5) G.hurtPlayer(this.dmg, this.name);
    }
  }

  spawnSlamRing(G) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.0, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4020, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    const fillDisc = new THREE.Mesh(new THREE.CircleGeometry(4.0, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4020, transparent: true, opacity: 0.25, depthWrite: false }));
    const grp = new THREE.Group(); grp.add(ring, fillDisc);
    grp.position.copy(this.root.position).setY(0.03);
    const self = this;
    G.beams.mesh(grp, this.def.windup, (o, k) => { fillDisc.scale.setScalar(Math.max(0.01, k)); o.position.x = self.root.position.x; o.position.z = self.root.position.z; });
  }

  animate(dt, moving, G) {
    const a = this.anim, p = this.parts, T = this.type;
    const wind = this.state === 'windup' ? 1 - this.stateT / (this.attack === 'rock' ? 0.9 : this.def.windup) : 0;
    if (T === 'slime') {
      const b = Math.abs(Math.sin(a * 6)) * (moving > 0.1 ? 1 : 0.4);
      p.body.scale.set(1 + (1 - b) * 0.15 + wind * 0.3, 0.75 * (0.8 + b * 0.35) - wind * 0.2, 1 + (1 - b) * 0.15 + wind * 0.3);
      this.model.position.y = b * 0.12;
      if (this.state === 'recover' && this.stateT > 0.6) this.model.position.z = 0.35; else this.model.position.z *= 0.9;
    } else if (T === 'skeleton') {
      const s = Math.sin(a * 7) * (moving > 0.1 ? 0.6 : 0.05);
      p.legL.rotation.x = s; p.legR.rotation.x = -s;
      p.armL.rotation.x = -s * 0.6;
      if (this.state === 'windup') p.armR.rotation.x = -2.6 * wind;
      else if (this.state === 'recover') p.armR.rotation.x = THREE.MathUtils.lerp(p.armR.rotation.x, 0.4, dt * 8);
      else p.armR.rotation.x = s * 0.6;
      p.skull.rotation.z = Math.sin(a * 2) * 0.1;
    } else if (T === 'ghost') {
      this.model.position.y = 0.55 + Math.sin(a * 2) * 0.15;
      p.body.rotation.y += dt;
      p.handGlow.scale.setScalar(0.5 + wind * 1.2);
      if (Math.random() < dt * 8) G.fx.emit(tmp.copy(this.root.position).setY(this.model.position.y + 0.3), 1, 0x6a50ff, { speed: 0.3, life: 1, gravity: -0.4 });
    } else if (T === 'golem') {
      const s = Math.sin(a * 3) * (moving > 0.1 ? 0.4 : 0.03);
      p.legL.rotation.x = s; p.legR.rotation.x = -s;
      if (this.state === 'windup') {
        if (this.attack === 'slam') { p.armL.rotation.x = p.armR.rotation.x = -2.8 * wind; }
        else { p.armR.rotation.x = -3 * wind; }
      } else if (this.state === 'recover') { p.armL.rotation.x *= 0.85; p.armR.rotation.x *= 0.85; }
      else { p.armL.rotation.x = -s; p.armR.rotation.x = s; }
      this.model.position.y = Math.abs(Math.sin(a * 3)) * 0.05 * (moving > 0.1 ? 1 : 0);
    }
  }
}
const tmpQ = new THREE.Quaternion();
function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

// ------------------------------------------------------------ Geschosse
const projGeo = new THREE.IcosahedronGeometry(1, 1);
const rockGeo = new THREE.DodecahedronGeometry(0.3, 0);
export class Projectile {
  constructor(G, { kind, pos, vel, owner, damage, radius = 0.15, color = 0xffffff, homing = 0, life = 4, gravity = 0, onHit = null, size = 0.15 }) {
    Object.assign(this, { kind, owner, damage, radius, color, homing, life, gravity, onHit });
    this.pos = pos.clone(); this.vel = vel.clone(); this.dead = false;
    if (kind === 'rock') {
      this.mesh = new THREE.Mesh(rockGeo, lam(0x7a6a60));
    } else {
      this.mesh = new THREE.Group();
      const core = new THREE.Mesh(projGeo, new THREE.MeshBasicMaterial({ color: kind === 'orb' ? 0x200830 : 0xffffff }));
      core.scale.setScalar(size * 0.55);
      this.mesh.add(core);
      this.mesh.add(glowSprite(color, size * 4.5));
    }
    this.mesh.position.copy(this.pos);
    G.scene.add(this.mesh);
  }
  update(dt, G) {
    this.life -= dt;
    if (this.homing > 0 && this.owner === 'player') {
      const target = G.findTarget(this.pos, tmp2.copy(this.vel).normalize(), 0.6, 25);
      if (target) {
        const want = target.center(V()).sub(this.pos).normalize().multiplyScalar(this.vel.length());
        this.vel.lerp(want, Math.min(1, this.homing * dt));
      }
    }
    this.vel.y -= this.gravity * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.mesh.position.copy(this.pos);
    if (this.kind === 'rock') this.mesh.rotation.x += dt * 5;
    // Partikelspur
    const trail = this.kind === 'fireball' ? 4 : this.kind === 'orb' ? 2 : this.kind === 'rock' ? 0 : 2;
    if (trail) G.fx.emit(this.pos, trail, this.kind === 'fireball' ? (Math.random() < 0.5 ? 0xff5a10 : 0xffc040) : this.color, { speed: 0.4, life: 0.4, spread: 0.5, gravity: this.kind === 'fireball' ? -1 : 0 });

    if (this.owner === 'player') {
      for (const e of G.enemies) {
        if (e.dead || e.state === 'spawn' && e.stateT > 0.6) continue;
        const c = e.center(tmp);
        const hr = e.radius + this.radius + (e.def.boss ? 0.6 : 0.15);
        if (c.distanceToSquared(this.pos) < hr * hr || (Math.abs(this.pos.y - c.y) < e.height * 0.5 && Math.hypot(this.pos.x - c.x, this.pos.z - c.z) < e.radius + this.radius)) {
          this.hit(G, e); return;
        }
      }
      // Gegnerische Geschosse abschießen
      for (const p of G.projectiles) {
        if (p.owner !== 'enemy' || p.dead) continue;
        if (p.pos.distanceToSquared(this.pos) < 0.45 * 0.45) { p.destroy(G, true); this.hit(G, null); return; }
      }
      if (G.checkInteractableHit(this.pos, this.radius + 0.25)) { this.hit(G, null); return; }
    } else {
      const head = G.playerHead;
      if (head.distanceToSquared(this.pos) < (this.radius + 0.28) ** 2) {
        G.hurtPlayer(this.damage, this.kind === 'rock' ? 'Felsbrocken' : 'Schattenkugel');
        this.destroy(G, true); return;
      }
    }
    if (this.pos.y < 0.02 || this.life <= 0 || Math.hypot(this.pos.x, this.pos.z) > 40) {
      if (this.owner === 'player') this.hit(G, null); else this.destroy(G, true);
    }
  }
  hit(G, enemy) {
    if (this.dead) return;
    this.onHit ? this.onHit(G, this.pos.clone(), enemy) : enemy && enemy.hurt(this.damage, G);
    this.destroy(G, false);
  }
  destroy(G, burst) {
    if (this.dead) return;
    this.dead = true;
    if (burst) G.fx.emit(this.pos, 18, this.kind === 'rock' ? 0xa09080 : this.color, { speed: 2.5, life: 0.5, gravity: 2 });
    G.scene.remove(this.mesh);
  }
}

// ------------------------------------------------------------ Beute
const coinGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12).rotateX(Math.PI / 2);
const coinMat = new THREE.MeshLambertMaterial({ color: 0xffc83a, emissive: 0x6a4a00 });
const orbGeo = new THREE.SphereGeometry(0.09, 10, 8);
const runeGeo = new THREE.OctahedronGeometry(0.11, 0);
export const PICKUP_INFO = {
  gold: { color: 0xffc83a }, hp: { color: 0xff4a5a }, mana: { color: 0x4aa0ff }, rune: { color: 0xc070ff },
};
export class Pickup {
  constructor(G, kind, pos, value) {
    this.kind = kind; this.value = value; this.dead = false;
    this.pos = pos.clone();
    const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2;
    this.vel = new THREE.Vector3(Math.cos(a) * s, 3 + Math.random() * 2.5, Math.sin(a) * s);
    this.t = Math.random() * 6; this.age = 0;
    const col = PICKUP_INFO[kind].color;
    this.mesh = new THREE.Group();
    if (kind === 'gold') this.mesh.add(new THREE.Mesh(coinGeo, coinMat));
    else if (kind === 'rune') this.mesh.add(new THREE.Mesh(runeGeo, new THREE.MeshBasicMaterial({ color: col })));
    else this.mesh.add(new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: col })));
    this.mesh.add(glowSprite(col, kind === 'gold' ? 0.35 : 0.6));
    this.mesh.position.copy(this.pos);
    G.scene.add(this.mesh);
  }
  update(dt, G) {
    this.t += dt; this.age += dt;
    const head = G.playerHead;
    const tx = head.x, tz = head.z, ty = Math.max(0.6, head.y - 0.7);
    const dx = tx - this.pos.x, dz = tz - this.pos.z, dxy = Math.hypot(dx, dz);
    // Nach dem Säubern des Gebiets fliegt alle Beute von selbst zum Spieler
    const magnet = G.waveState === 'cleared' && this.age > 1.2 ? 100 : 3.2;
    if (this.age > 0.6 && dxy < magnet) {
      // Magnet zum Spieler
      const dy = ty - this.pos.y;
      const d = Math.hypot(dx, dy, dz);
      const sp = 7;
      this.pos.x += dx / d * sp * dt; this.pos.y += dy / d * sp * dt; this.pos.z += dz / d * sp * dt;
      if (d < 0.55) { G.collectPickup(this); this.destroy(G); return; }
    } else {
      this.vel.y -= 12 * dt;
      this.pos.addScaledVector(this.vel, dt);
      const floor = 0.3 + Math.sin(this.t * 3) * 0.05;
      if (this.pos.y < floor) { this.pos.y = floor; this.vel.set(this.vel.x * 0.3, Math.abs(this.vel.y) * 0.25, this.vel.z * 0.3); if (Math.abs(this.vel.y) < 0.4) this.vel.set(0, 0, 0); }
      resolveCollision(this.pos, 0.1, G.area.colliders, G.arenaR - 0.3);
    }
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y += dt * 3;
  }
  destroy(G) { this.dead = true; G.scene.remove(this.mesh); }
}
